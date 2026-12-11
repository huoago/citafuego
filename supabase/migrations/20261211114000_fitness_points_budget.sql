alter table public.fitness_points_ledger drop constraint fitness_points_ledger_serial_fkey,
  drop constraint fitness_points_ledger_kind_check, drop constraint fitness_points_ledger_check,
  alter column serial type bigint, add column referral_id uuid;
alter table public.fitness_points_issuance drop constraint fitness_points_issuance_serial_check,
  alter column serial type bigint, add column pool text, add column epoch integer,
  add constraint fitness_issuance_serial_v2 check(serial between 1 and 819200000000),
  add constraint fitness_issuance_pool_v2 check(
    (pool is null and epoch is null) or (pool is not null and pool in ('signup','referral','conquest') and epoch between 0 and 16 and epoch is not null));
alter table public.fitness_points_ledger add foreign key(serial) references public.fitness_points_issuance(serial),
  add unique(referral_id),
  add constraint fitness_ledger_v2 check(
    (kind='conquest' and units>0 and serial is not null and attempt_id is not null and territory_center is not null and receipt_secret is not null and referral_id is null)
    or (kind='palette' and units=-8192 and serial is null and attempt_id is null and territory_center is null and receipt_secret is null and referral_id is null)
    or (kind in ('signup','referral') and units>0 and serial is not null and attempt_id is null and territory_center is null and receipt_secret is not null
      and ((kind='signup' and referral_id is null) or (kind='referral' and referral_id is not null))));
create unique index fitness_points_signup_once on public.fitness_points_ledger(owner_id) where kind='signup';

alter table public.fitness_points_supply drop constraint fitness_points_supply_issued_check,
  drop constraint fitness_points_supply_last_serial_check, alter column last_serial type bigint, alter column issued type bigint,
  add column launched_at timestamptz not null default clock_timestamp(),
  add constraint fitness_supply_v2 check(issued between 0 and 819200000000 and last_serial between 0 and issued);

create table public.fitness_points_pools (
  name text primary key check(name in ('signup','referral','conquest','reserve','retirement')),
  issued bigint not null default 0 check(issued between 0 and 204800000000),
  check(name not in ('reserve','retirement') or issued=0)
);
insert into public.fitness_points_pools(name) values('signup'),('referral'),('conquest'),('reserve'),('retirement');
update public.fitness_points_pools set issued=(select issued from public.fitness_points_supply where id) where name='conquest';
alter table public.fitness_points_pools enable row level security;
revoke all on public.fitness_points_pools from public,anon,authenticated;
grant select,update on public.fitness_points_pools to service_role;

create function public.fitness_points_epoch(p_launched timestamptz,p_now timestamptz)
returns integer language sql immutable strict set search_path='' as $$
  select greatest(0,extract(year from age(p_now at time zone 'UTC',p_launched at time zone 'UTC'))::integer / 4);
$$;

create function public.fitness_points_v2_reward(p_pool text,p_epoch integer)
returns integer language sql immutable set search_path='' as $$
  select case when p_epoch between 0 and 16 then
    (case p_pool when 'signup' then 2048 when 'referral' then 4096 when 'conquest' then 65536 else 0 end) >> p_epoch
  else 0 end;
$$;

create function public.fitness_points_mint(p_owner uuid,p_pool text,p_source uuid default null,
  p_center extensions.geography default null)
returns integer language plpgsql security invoker set search_path='' as $$
declare
  supply public.fitness_points_supply%rowtype;
  earned integer;
  epoch_no integer;
  serial_no bigint;
  pool_count bigint;
  secret uuid:=gen_random_uuid();
  commitment_hash text;
  next_hash text;
  at_time timestamptz;
begin
  perform pg_advisory_xact_lock(7641,hashtext(p_owner::text));
  if exists(select 1 from public.fitness_points_ledger
    where (p_pool='signup' and owner_id=p_owner and kind='signup')
       or (p_pool='referral' and referral_id=p_source)
       or (p_pool='conquest' and attempt_id=p_source)) then return 0; end if;
  select * into strict supply from public.fitness_points_supply where id for update;
  at_time:=clock_timestamp();
  epoch_no:=public.fitness_points_epoch(supply.launched_at,at_time);
  earned:=public.fitness_points_v2_reward(p_pool,epoch_no);
  if earned=0 then return 0; end if;
  select issued into strict pool_count from public.fitness_points_pools where name=p_pool;
  if pool_count+earned>204800000000 then return 0; end if;
  serial_no:=supply.last_serial+1;
  commitment_hash:=encode(sha256(convert_to(p_owner::text||':'||secret::text,'UTF8')),'hex');
  next_hash:=encode(sha256(convert_to(supply.last_hash||':'||serial_no||':'||earned||':'||commitment_hash||':'||p_pool||':'||epoch_no,'UTF8')),'hex');
  insert into public.fitness_points_issuance(serial,units,commitment,hash,pool,epoch)
    values(serial_no,earned,commitment_hash,next_hash,p_pool,epoch_no);
  insert into public.fitness_points_ledger(owner_id,created_at,units,kind,attempt_id,serial,territory_center,receipt_secret,referral_id)
    values(p_owner,at_time,earned,p_pool,case when p_pool='conquest' then p_source end,serial_no,p_center,secret,
      case when p_pool='referral' then p_source end);
  update public.fitness_points_pools set issued=issued+earned where name=p_pool;
  update public.fitness_points_supply set last_serial=serial_no,issued=issued+earned,last_hash=next_hash where id;
  return earned;
end;
$$;

create or replace function public.fitness_points_on_conquest()
returns trigger language plpgsql security invoker set search_path='' as $$
declare attempt uuid; center extensions.geography; at_time timestamptz:=clock_timestamp();
begin
  if tg_op='UPDATE' and new.owner_id is not distinct from old.owner_id then return new; end if;
  select id into attempt from public.fitness_territory_attempts where owner_id=new.owner_id and used_at is null;
  if attempt is null then return new; end if;
  perform pg_advisory_xact_lock(7641,hashtext(new.owner_id::text));
  center:=extensions.st_pointonsurface(new.shape)::extensions.geography;
  if (select count(*) from public.fitness_points_ledger
      where owner_id=new.owner_id and kind='conquest' and created_at>=date_trunc('day',at_time,'UTC'))>=3
    or exists(select 1 from public.fitness_points_ledger
      where owner_id=new.owner_id and kind='conquest' and created_at>at_time-interval '168 hours'
        and extensions.st_dwithin(territory_center,center,150)) then return new; end if;
  perform public.fitness_points_mint(new.owner_id,'conquest',attempt,center);
  return new;
end;
$$;

create function public.fitness_points_signup_check(p_owner uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if exists(select 1 from public.fitness_points_supply s
    join auth.users u on u.id=p_owner
    join public.profiles p on p.id=u.id
    where s.id and u.created_at>=s.launched_at and p.status='active' and
      ((u.email_confirmed_at is not null and coalesce(u.email,'')<>'' and lower(u.email) not like '%@accounts.citafuego.invalid') or
       (u.phone_confirmed_at is not null and coalesce(u.phone,'')<>''))) then
    perform public.fitness_points_mint(p_owner,'signup');
  end if;
end;
$$;

create function public.fitness_points_on_signup_qualification()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform public.fitness_points_signup_check(new.id);
  return new;
end;
$$;
create trigger fitness_points_signup_profile after insert or update of status on public.profiles
for each row when (new.status='active') execute function public.fitness_points_on_signup_qualification();
create trigger fitness_points_signup_contact after update of email,email_confirmed_at,phone,phone_confirmed_at on auth.users
for each row when (old.email is distinct from new.email or old.phone is distinct from new.phone or
  old.email_confirmed_at is distinct from new.email_confirmed_at or old.phone_confirmed_at is distinct from new.phone_confirmed_at) execute function public.fitness_points_on_signup_qualification();

create function public.fitness_points_on_qualified_referral()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.status is distinct from new.status and exists(select 1 from public.fitness_points_supply
    where id and new.created_at>=launched_at) then
    perform public.fitness_points_mint(new.inviter_user_id,'referral',new.id);
  end if;
  return new;
end;
$$;
create trigger fitness_points_referral after update of status on public.referrals
for each row when (new.status='qualified') execute function public.fitness_points_on_qualified_referral();

create function public.fitness_points_read_v2(p_owner uuid,p_after bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'serial',s.last_serial,'issued',s.issued,'hash',s.last_hash,
    'launchedAt',s.launched_at,'epoch',e.current_epoch,
    'nextHalving',((s.launched_at at time zone 'UTC')+make_interval(years=>4*(e.current_epoch+1))) at time zone 'UTC',
    'retiredUnits',least(e.current_epoch,4)::bigint*51200000000,
    'pools',(select jsonb_object_agg(name,issued) from public.fitness_points_pools),
    'balance',case when p_owner is null then null else
      (select coalesce(sum(units),0) from public.fitness_points_ledger where owner_id=p_owner) end,
    'palette',exists(select 1 from public.fitness_points_ledger where owner_id=p_owner and kind='palette'),
    'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at desc) from (
      select units,kind,serial,created_at from public.fitness_points_ledger
      where owner_id=p_owner order by created_at desc limit 20
    ) h),'[]'::jsonb),
    'receipts',coalesce((select jsonb_agg(to_jsonb(r) order by r.serial) from (
      select serial,units,commitment,hash,pool,epoch from public.fitness_points_issuance where serial>p_after order by serial limit 100
    ) r),'[]'::jsonb)
  ) from public.fitness_points_supply s
  cross join lateral (select public.fitness_points_epoch(s.launched_at,statement_timestamp()) current_epoch) e where s.id;
$$;

revoke execute on function public.fitness_points_epoch(timestamptz,timestamptz),
  public.fitness_points_v2_reward(text,integer),public.fitness_points_mint(uuid,text,uuid,extensions.geography),
  public.fitness_points_signup_check(uuid),public.fitness_points_on_signup_qualification(),
  public.fitness_points_on_qualified_referral(),public.fitness_points_read_v2(uuid,bigint) from public,anon,authenticated;
grant execute on function public.fitness_points_epoch(timestamptz,timestamptz),
  public.fitness_points_v2_reward(text,integer),public.fitness_points_mint(uuid,text,uuid,extensions.geography),
  public.fitness_points_read_v2(uuid,bigint) to service_role;
