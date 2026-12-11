create table public.fitness_points_supply (
  id boolean primary key default true check(id),
  last_serial integer not null default 0 check(last_serial between 0 and 11264),
  issued integer not null default 0 check(issued between 0 and 134152192),
  last_hash text not null default repeat('0',64) check(last_hash ~ '^[0-9a-f]{64}$')
);
insert into public.fitness_points_supply default values;

create table public.fitness_points_issuance (
  serial integer primary key check(serial between 1 and 11264),
  units integer not null check(units > 0),
  commitment text not null unique check(commitment ~ '^[0-9a-f]{64}$'),
  hash text not null unique check(hash ~ '^[0-9a-f]{64}$')
);

create table public.fitness_points_ledger (
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  units integer not null check(units between -8192 and 65536 and units <> 0),
  kind text not null check(kind in ('conquest','palette')),
  attempt_id uuid unique,
  serial integer unique references public.fitness_points_issuance(serial),
  territory_center extensions.geography(Point,4326),
  receipt_secret uuid,
  check (
    (kind='conquest' and units>0 and serial is not null and attempt_id is not null and territory_center is not null and receipt_secret is not null)
    or (kind='palette' and units=-8192 and serial is null and attempt_id is null and territory_center is null and receipt_secret is null)
  )
);
create index fitness_points_owner_time on public.fitness_points_ledger(owner_id,created_at desc);
create unique index fitness_points_palette_once on public.fitness_points_ledger(owner_id) where kind='palette';

alter table public.fitness_points_supply enable row level security;
alter table public.fitness_points_issuance enable row level security;
alter table public.fitness_points_ledger enable row level security;
revoke all on public.fitness_points_supply,public.fitness_points_issuance,public.fitness_points_ledger from public,anon,authenticated;
grant select,insert,update on public.fitness_points_supply,public.fitness_points_issuance,public.fitness_points_ledger to service_role;

create function public.fitness_points_on_conquest()
returns trigger language plpgsql security invoker set search_path='' as $$
declare
  attempt uuid;
  center extensions.geography;
  old_supply public.fitness_points_supply%rowtype;
  earned integer;
  serial_no integer;
  next_hash text;
  secret uuid:=gen_random_uuid();
  commitment_hash text;
  at_time timestamptz := clock_timestamp();
begin
  if tg_op='UPDATE' and new.owner_id is not distinct from old.owner_id then return new; end if;
  select id into attempt from public.fitness_territory_attempts where owner_id=new.owner_id and used_at is null;
  if attempt is null then return new; end if;
  perform pg_advisory_xact_lock(7641,hashtext(new.owner_id::text));
  center := extensions.st_pointonsurface(new.shape)::extensions.geography;
  if exists(select 1 from public.fitness_points_ledger where attempt_id=attempt) then return new; end if;
  if (select count(*) from public.fitness_points_ledger
      where owner_id=new.owner_id and kind='conquest' and created_at>=date_trunc('day',at_time,'UTC'))>=3
    or exists(select 1 from public.fitness_points_ledger
      where owner_id=new.owner_id and kind='conquest' and created_at>at_time-interval '168 hours'
        and extensions.st_dwithin(territory_center,center,150)) then return new; end if;
  select * into strict old_supply from public.fitness_points_supply where id for update;
  if old_supply.last_serial>=11264 then return new; end if;
  serial_no:=old_supply.last_serial+1;
  earned:=65536 >> ((serial_no-1)/1024);
  commitment_hash:=encode(sha256(convert_to(new.owner_id::text||':'||secret::text,'UTF8')),'hex');
  next_hash:=encode(sha256(convert_to(old_supply.last_hash||':'||serial_no||':'||earned||':'||commitment_hash,'UTF8')),'hex');
  insert into public.fitness_points_issuance values(serial_no,earned,commitment_hash,next_hash);
  insert into public.fitness_points_ledger(owner_id,created_at,units,kind,attempt_id,serial,territory_center,receipt_secret)
    values(new.owner_id,at_time,earned,'conquest',attempt,serial_no,center,secret);
  update public.fitness_points_supply set last_serial=serial_no,issued=issued+earned,last_hash=next_hash where id;
  return new;
end;
$$;
create trigger fitness_points_award after insert or update of owner_id on public.fitness_territories
for each row execute function public.fitness_points_on_conquest();

create function public.fitness_points_read(p_owner uuid,p_after integer)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'serial',s.last_serial,'issued',s.issued,'hash',s.last_hash,
    'balance',case when p_owner is null then null else
      (select coalesce(sum(units),0) from public.fitness_points_ledger where owner_id=p_owner) end,
    'palette',exists(select 1 from public.fitness_points_ledger where owner_id=p_owner and kind='palette'),
    'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at desc) from (
      select units,kind,serial,created_at from public.fitness_points_ledger
      where owner_id=p_owner order by created_at desc limit 20
    ) h),'[]'::jsonb),
    'receipts',coalesce((select jsonb_agg(to_jsonb(r) order by r.serial) from (
      select serial,units,commitment,hash from public.fitness_points_issuance where serial>p_after order by serial limit 100
    ) r),'[]'::jsonb)
  ) from public.fitness_points_supply s where id;
$$;

create function public.fitness_points_redeem(p_owner uuid)
returns text language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(7641,hashtext(p_owner::text));
  if exists(select 1 from public.fitness_points_ledger where owner_id=p_owner and kind='palette') then return 'already'; end if;
  if (select coalesce(sum(units),0) from public.fitness_points_ledger where owner_id=p_owner)<8192 then return 'insufficient'; end if;
  insert into public.fitness_points_ledger(owner_id,units,kind) values(p_owner,-8192,'palette');
  return 'ok';
end;
$$;

revoke execute on function public.fitness_points_on_conquest(),public.fitness_points_read(uuid,integer),public.fitness_points_redeem(uuid)
  from public,anon,authenticated;
grant execute on function public.fitness_points_on_conquest(),public.fitness_points_read(uuid,integer),public.fitness_points_redeem(uuid)
  to service_role;

create function public.fitness_territory_claim_reward(p_owner uuid,p_attempt uuid,p_first timestamptz,p_last timestamptz,
  p_boundary jsonb,p_mode text,p_speed double precision,p_name text,p_color text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; granted integer;
begin
  result:=public.fitness_territory_claim(p_owner,p_attempt,p_first,p_last,p_boundary,p_mode,p_speed,p_name,p_color);
  if result->>'status'<>'ok' then return result; end if;
  select units into granted from public.fitness_points_ledger where attempt_id=p_attempt and owner_id=p_owner;
  return result||jsonb_build_object('rewardUnits',coalesce(granted,0));
end;
$$;
revoke execute on function public.fitness_territory_claim_reward(uuid,uuid,timestamptz,timestamptz,jsonb,text,double precision,text,text)
  from public,anon,authenticated;
grant execute on function public.fitness_territory_claim_reward(uuid,uuid,timestamptz,timestamptz,jsonb,text,double precision,text,text)
  to service_role;
