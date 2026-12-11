create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
grant usage on schema extensions to service_role;

create table public.fitness_territories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  mode text not null check (mode in ('walk','run','ride')),
  speed double precision not null check (speed between 2 and 65),
  area double precision not null check (area between 1500 and 5000000),
  shape extensions.geometry(Polygon,4326) not null,
  protected_until timestamptz not null
);
create index fitness_territories_shape on public.fitness_territories using gist (shape);
create index fitness_territories_owner on public.fitness_territories (owner_id);

create table public.fitness_territory_attempts (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  target_id uuid,
  started_at timestamptz not null,
  used_at timestamptz
);
alter table public.fitness_territories enable row level security;
alter table public.fitness_territory_attempts enable row level security;
revoke all on public.fitness_territories, public.fitness_territory_attempts from public, anon, authenticated;
grant select,insert,update,delete on public.fitness_territories, public.fitness_territory_attempts to service_role;

create function public.fitness_territory_map(p_owner uuid, p_west double precision, p_south double precision, p_east double precision, p_north double precision)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (
    select id,name,color,mode,round(speed::numeric,2) speed,round(area::numeric) area,
      protected_until as "protectedUntil",coalesce(owner_id=p_owner,false) as mine,
      extensions.st_asgeojson(shape,6)::jsonb as shape
    from public.fitness_territories
    where shape OPERATOR(extensions.&&) extensions.st_makeenvelope(p_west,p_south,p_east,p_north,4326)
    order by protected_until desc, id limit 250
  ) s;
$$;

create function public.fitness_territory_start(p_owner uuid, p_target uuid default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare now_time timestamptz := clock_timestamp(); fresh uuid;
begin
  if p_target is not null and not exists(
    select 1 from public.fitness_territories where id=p_target and owner_id<>p_owner and protected_until<=now_time
  ) then return jsonb_build_object('status','target_unavailable'); end if;
  insert into public.fitness_territory_attempts(owner_id,target_id,started_at)
  values (p_owner,p_target,now_time)
  on conflict (owner_id) do update set id=gen_random_uuid(),target_id=p_target,started_at=now_time,used_at=null
  where fitness_territory_attempts.started_at <= now_time - interval '8 seconds'
  returning id into fresh;
  if fresh is null then return jsonb_build_object('status','wait'); end if;
  return jsonb_build_object('status','ok','id',fresh,'startedAt',now_time);
end;
$$;

create function public.fitness_territory_claim(p_owner uuid, p_attempt uuid, p_first timestamptz, p_last timestamptz,
  p_boundary jsonb, p_mode text, p_speed double precision, p_name text, p_color text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  attempt public.fitness_territory_attempts%rowtype;
  target public.fitness_territories%rowtype;
  boundary extensions.geometry;
  claimed_area double precision;
  now_time timestamptz := clock_timestamp();
  claim_id uuid;
begin
  select * into attempt from public.fitness_territory_attempts where owner_id=p_owner and id=p_attempt for update;
  if not found or attempt.used_at is not null
    or p_first < attempt.started_at - interval '10 seconds'
    or p_first > attempt.started_at + interval '10 minutes'
    or p_last > now_time + interval '10 seconds'
    or p_last < now_time - interval '90 minutes'
    or now_time - attempt.started_at > interval '8 hours'
    or p_last-p_first < interval '40 seconds' then return jsonb_build_object('status','attempt'); end if;

  boundary := extensions.st_geomfromgeojson(p_boundary);
  if extensions.st_geometrytype(boundary) <> 'ST_Polygon' or not extensions.st_isvalid(boundary) then
    return jsonb_build_object('status','boundary');
  end if;
  boundary := extensions.st_simplifypreservetopology(boundary, 0.000065);
  claimed_area := extensions.st_area(boundary::extensions.geography);
  if claimed_area not between 1500 and 5000000 then return jsonb_build_object('status','boundary'); end if;

  -- Serialize claim, release and metadata changes to enforce single ownership.
  perform pg_advisory_xact_lock(76110260);
  now_time := clock_timestamp();
  if attempt.target_id is not null then
    select * into target from public.fitness_territories where id=attempt.target_id for update;
    if not found or target.owner_id=p_owner then return jsonb_build_object('status','target_unavailable'); end if;
    if target.protected_until>now_time then return jsonb_build_object('status','protected'); end if;
    if p_speed<=target.speed then return jsonb_build_object('status','too_slow'); end if;
    if not extensions.st_intersects(target.shape,boundary)
      or extensions.st_area(extensions.st_collectionextract(extensions.st_intersection(target.shape,boundary),3)::extensions.geography) < target.area*0.8
      or claimed_area > target.area*1.5 then
      return jsonb_build_object('status','coverage');
    end if;
    update public.fitness_territories set owner_id=p_owner,name=p_name,color=p_color,mode=p_mode,speed=p_speed,
      protected_until=now_time + interval '168 hours' where id=target.id returning id into claim_id;
  else
    if exists (select 1 from public.fitness_territories where extensions.st_intersects(shape,boundary)
      and extensions.st_area(extensions.st_collectionextract(extensions.st_intersection(shape,boundary),3)::extensions.geography)>20) then
      return jsonb_build_object('status','overlap');
    end if;
    insert into public.fitness_territories(owner_id,name,color,mode,speed,area,shape,protected_until)
    values(p_owner,p_name,p_color,p_mode,p_speed,claimed_area,boundary,now_time + interval '168 hours') returning id into claim_id;
  end if;
  update public.fitness_territory_attempts set used_at=now_time where owner_id=p_owner;
  return jsonb_build_object('status','ok','id',claim_id);
end;
$$;

create function public.fitness_territory_edit(p_owner uuid, p_id uuid, p_name text, p_color text, p_release boolean)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(76110260);
  if p_release then
    delete from public.fitness_territories where id=p_id and owner_id=p_owner;
  else
    update public.fitness_territories set name=p_name,color=p_color where id=p_id and owner_id=p_owner;
  end if;
  return found;
end;
$$;

revoke execute on function public.fitness_territory_map(uuid,double precision,double precision,double precision,double precision),
  public.fitness_territory_start(uuid,uuid),
  public.fitness_territory_claim(uuid,uuid,timestamptz,timestamptz,jsonb,text,double precision,text,text),
  public.fitness_territory_edit(uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.fitness_territory_map(uuid,double precision,double precision,double precision,double precision),
  public.fitness_territory_start(uuid,uuid),
  public.fitness_territory_claim(uuid,uuid,timestamptz,timestamptz,jsonb,text,double precision,text,text),
  public.fitness_territory_edit(uuid,uuid,text,text,boolean) to service_role;
