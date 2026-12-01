-- CitaFuego showcase directory (personal profiles and lifestyle photos).
-- Additive and idempotent. It does not delete dating data. Swipe / AI Match /
-- chat / video calls remain available behind their existing feature flags and
-- are no longer the primary public product.

-- ---------------------------------------------------------------------------
-- 1. Feature toggles for legacy interaction modules
-- ---------------------------------------------------------------------------
insert into public.feature_flags(key,enabled)
values
  ('SWIPE_ENABLED',true),
  ('AI_MATCH_ENABLED',true),
  ('CHAT_ENABLED',true),
  ('VIDEO_CALLS_ENABLED',true),
  ('SHOWCASE_DIRECTORY_ENABLED',true)
on conflict(key) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Public visibility controls on profiles (defaults keep existing privacy)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists public_visibility text not null default 'authenticated'
  check (public_visibility in ('public','authenticated','hidden'));
alter table public.profiles
  add column if not exists public_index_enabled boolean not null default false;
alter table public.profiles
  add column if not exists show_age boolean not null default false;
alter table public.profiles
  add column if not exists show_city boolean not null default true;
alter table public.profiles
  add column if not exists show_district boolean not null default true;

-- ---------------------------------------------------------------------------
-- 3. Profile favorites (public directory bookmarking)
-- ---------------------------------------------------------------------------
create table if not exists public.profile_favorites(
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,profile_id),
  check(user_id<>profile_id)
);
create index if not exists profile_favorites_profile_idx on public.profile_favorites(profile_id,created_at desc);
alter table public.profile_favorites enable row level security;
drop policy if exists profile_favorites_self_all on public.profile_favorites;
create policy profile_favorites_self_all on public.profile_favorites
  for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on table public.profile_favorites from anon;
grant select,insert,delete on table public.profile_favorites to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Optional life videos on profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profile_videos(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  cover_path text,
  status text not null default 'pending' check(status in ('pending','approved','rejected','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profile_videos_user_idx on public.profile_videos(user_id,created_at desc);
alter table public.profile_videos enable row level security;
drop policy if exists profile_videos_owner_read on public.profile_videos;
create policy profile_videos_owner_read on public.profile_videos
  for select to authenticated using(user_id=auth.uid() or public.is_trust_admin(auth.uid()));
revoke all on table public.profile_videos from anon;

-- Private storage bucket for life videos (owner upload, admin read, signed URLs only)
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    values('profile-videos','profile-videos',false,52428800,array['video/mp4','video/webm'])
    on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
  end if;
end $$;
do $$ begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists profile_videos_owner_insert on storage.objects;
    create policy profile_videos_owner_insert on storage.objects
      for insert to authenticated with check (bucket_id='profile-videos' and owner=auth.uid());
    drop policy if exists profile_videos_owner_select on storage.objects;
    create policy profile_videos_owner_select on storage.objects
      for select to authenticated using (bucket_id='profile-videos' and (owner=auth.uid() or public.is_trust_admin(auth.uid())));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Public directory RPCs (aggregate and privacy-safe; anon allowed)
-- ---------------------------------------------------------------------------

create or replace function public.profile_handle_for(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select coalesce((select h.handle from public.social_handles h where h.user_id=p_user),'u'||left(replace(p_user::text,'-',''),16));
$$;
revoke all on function public.profile_handle_for(uuid) from public;
grant execute on function public.profile_handle_for(uuid) to anon,authenticated;

create or replace function public.resolve_profile_handle(p_handle text)
returns uuid language sql stable security definer set search_path=public as $$
  select coalesce(
    (select h.user_id from public.social_handles h where h.handle=lower(trim(coalesce(p_handle,'')))),
    (select p.id from public.profiles p where left(replace(p.id::text,'-',''),16)=substring(lower(trim(coalesce(p_handle,''))),2)
     and lower(trim(coalesce(p_handle,''))) similar to 'u[0-9a-f]{16}')
  );
$$;
revoke all on function public.resolve_profile_handle(text) from public;
grant execute on function public.resolve_profile_handle(text) to anon,authenticated;

-- Signed URLs are produced by the application layer via the storage API
-- (storage.createSignedUrls), because this project's storage schema has no
-- storage.create_signed_url SQL function. These helpers return raw paths so
-- the caller can sign them with the viewer's own credentials.

create or replace function public.sign_profile_photo(p_path text)
returns text language sql stable security definer set search_path=public as $$
  select p_path;
$$;
revoke all on function public.sign_profile_photo(text) from public;
grant execute on function public.sign_profile_photo(text) to anon,authenticated;

create or replace function public.sign_profile_video(p_path text)
returns text language sql stable security definer set search_path=public as $$
  select p_path;
$$;
revoke all on function public.sign_profile_video(text) from public;
grant execute on function public.sign_profile_video(text) to anon,authenticated;

create or replace function public.public_profile_photo_url(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select photo.storage_path
  from public.profile_photos photo
  where photo.user_id=p_user and photo.status='approved' and photo.recommendation_status='eligible'
  order by photo.is_primary desc,photo.position asc,photo.created_at asc
  limit 1;
$$;
revoke all on function public.public_profile_photo_url(uuid) from public;
grant execute on function public.public_profile_photo_url(uuid) to anon,authenticated;

create or replace function public.is_profile_publicly_visible(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1 from public.profiles p
    where p.id=p_user and p.status='active' and p.public_visibility='public'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
$$;
revoke all on function public.is_profile_publicly_visible(uuid) from public;
grant execute on function public.is_profile_publicly_visible(uuid) to anon,authenticated;

create or replace function public.get_public_profiles_page(
  p_city text default null,
  p_district text default null,
  p_query text default null,
  p_verified boolean default false,
  p_has_photo boolean default false,
  p_sort text default 'recommended',
  p_offset integer default 0,
  p_limit integer default 24
) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_limit int:=least(greatest(coalesce(p_limit,24),1),60);
  v_offset int:=greatest(coalesce(p_offset,0),0);
begin
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_key desc,x.display_name),'[]'::jsonb)
    from (
      select
        p.id,
        public.profile_handle_for(p.id) as handle,
        p.display_name,
        case when p.show_city then p.city else null end as city,
        case when p.show_district then p.district else null end as district,
        left(coalesce(p.bio,''),160) as bio,
        case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end as age,
        coalesce(ints.labels,'{}'::text[]) as interests,
        photo.storage_path is not null as has_photo,
        public.public_profile_photo_url(p.id) as photo_url,
        (select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status='approved') as photo_count,
        p.verification_badge as verified,
        case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false
             else public.boost_weight_for_user(p.id)>1 end as is_boosted,
        p.updated_at,
        case
          when coalesce(p_sort,'recommended')='newest' then extract(epoch from p.created_at)::numeric
          when coalesce(p_sort,'recommended')='updated' then extract(epoch from p.updated_at)::numeric
          when coalesce(p_sort,'recommended')='verified' then case when p.verification_badge then 1e10 else 0 end::numeric
          else extract(epoch from p.updated_at)::numeric
             + case when p.verification_badge then 100000 else 0 end
             + case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then 0
                    else (public.boost_weight_for_user(p.id)-1)*1e9 end
        end as sort_key
      from public.profiles p
      join public.user_private up on up.user_id=p.id
      left join lateral(
        select ph.storage_path from public.profile_photos ph
        where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'
        order by ph.is_primary desc,ph.position asc limit 1
      ) photo on true
      left join lateral(
        select array_agg(i.label_es order by i.label_es) labels
        from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active
        where pi.user_id=p.id
      ) ints on true
      where p.status='active'
        and p.public_visibility='public'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
        and (p_city is null or lower(p.city)=lower(trim(p_city)))
        and (p_district is null or lower(p.district)=lower(trim(p_district)))
        and (p_query is null or p.display_name ilike '%'||trim(p_query)||'%' or coalesce(p.bio,'') ilike '%'||trim(p_query)||'%' or coalesce(p.district,'') ilike '%'||trim(p_query)||'%')
        and (not p_verified or p.verification_badge)
        and (not p_has_photo or photo.storage_path is not null)
      order by 15 desc,p.display_name
      offset v_offset limit v_limit
    ) x
  );
end; $$;
revoke all on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer) from public;
grant execute on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer) to anon,authenticated;

create or replace function public.get_public_profile_showcase(p_handle text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_user uuid:=public.resolve_profile_handle(p_handle);
  v_result jsonb;
begin
  if v_user is null then return null; end if;
  if not public.is_profile_publicly_visible(v_user) then return jsonb_build_object('id',v_user,'visible',false); end if;
  select jsonb_build_object(
    'visible',true,
    'id',p.id,
    'handle',public.profile_handle_for(p.id),
    'displayName',p.display_name,
    'bio',p.bio,
    'city',case when p.show_city then p.city else null end,
    'district',case when p.show_district then p.district else null end,
    'age',case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end,
    'verified',p.verification_badge,
    'occupation',p.occupation,
    'languages',p.languages,
    'updatedAt',p.updated_at,
    'isBoosted',case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false else public.boost_weight_for_user(p.id)>1 end,
    'interests',(select coalesce(array_agg(i.label_es order by i.label_es),'{}'::text[]) from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active where pi.user_id=p.id),
    'photos',(select coalesce(jsonb_agg(jsonb_build_object('id',ph.id,'position',ph.position,'primary',ph.is_primary,'url',public.sign_profile_photo(ph.storage_path)) order by ph.is_primary desc,ph.position asc),'[]'::jsonb) from public.profile_photos ph where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'),
    'videos',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'url',public.sign_profile_video(v.storage_path)) order by v.created_at desc),'[]'::jsonb) from public.profile_videos v where v.user_id=p.id and v.status='approved'),
    'followers',(select count(*)::int from public.social_follows f where f.followed_id=p.id),
    'favorites',(select count(*)::int from public.profile_favorites f where f.profile_id=p.id)
  ) into v_result
  from public.profiles p join public.user_private up on up.user_id=p.id
  where p.id=v_user;
  return v_result;
end; $$;
revoke all on function public.get_public_profile_showcase(text) from public;
grant execute on function public.get_public_profile_showcase(text) to anon,authenticated;

create or replace function public.toggle_profile_favorite(p_profile uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); v_added boolean:=false;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_profile is null or p_profile=u then raise exception 'invalid_target'; end if;
  delete from public.profile_favorites f where f.user_id=u and f.profile_id=p_profile;
  if not found then
    insert into public.profile_favorites(user_id,profile_id) values(u,p_profile);
    v_added:=true;
  end if;
  return jsonb_build_object('ok',true,'favorited',v_added);
end; $$;
revoke all on function public.toggle_profile_favorite(uuid) from public,anon;
grant execute on function public.toggle_profile_favorite(uuid) to authenticated;

create or replace function public.get_my_profile_favorites()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare u uuid:=auth.uid();
begin
  if u is null then return '[]'::jsonb; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'handle',public.profile_handle_for(p.id),'displayName',p.display_name,
      'city',case when p.show_city then p.city else null end,
      'district',case when p.show_district then p.district else null end,
      'verified',p.verification_badge,
      'photoUrl',public.public_profile_photo_url(p.id)
    ) order by f.created_at desc),'[]'::jsonb)
    from public.profile_favorites f join public.profiles p on p.id=f.profile_id
    where f.user_id=u and p.status='active'
  );
end; $$;
revoke all on function public.get_my_profile_favorites() from public,anon;
grant execute on function public.get_my_profile_favorites() to authenticated;

create or replace function public.public_profile_counts_by_city()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return (
    select jsonb_agg(jsonb_build_object('city',city,'district',coalesce(district,''),'count',total) order by total desc)
    from (
      select p.city, p.district, count(*)::int as total
      from public.profiles p
      where p.status='active' and p.public_visibility='public'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
      group by p.city,p.district
    ) x
  );
end; $$;
revoke all on function public.public_profile_counts_by_city() from public;
grant execute on function public.public_profile_counts_by_city() to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 6. Moderation queue for showcase text/links
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_queue(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null check(kind in ('profile_text','photo','video','link','promotion')),
  ref_id text,
  status text not null default 'pending' check(status in ('pending','approved','rejected','escalated')),
  risk_flags text[] not null default '{}'::text[],
  note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);
create index if not exists moderation_queue_pending_idx on public.moderation_queue(status,created_at) where status='pending';
alter table public.moderation_queue enable row level security;
drop policy if exists moderation_queue_deny_direct on public.moderation_queue;
create policy moderation_queue_deny_direct on public.moderation_queue
  for all to authenticated using(false) with check(false);
revoke all on table public.moderation_queue from anon,authenticated;

create or replace function public.admin_list_moderation_queue(p_status text default 'pending')
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',q.id,'kind',q.kind,'refId',q.ref_id,'userId',q.user_id,
      'status',q.status,'riskFlags',coalesce(q.risk_flags,'{}'::text[]),
      'note',q.note,'createdAt',q.created_at,'reviewedAt',q.reviewed_at
    ) order by q.created_at desc),'[]'::jsonb)
    from public.moderation_queue q
    where q.status=coalesce(p_status,'pending')
  );
end; $$;
revoke all on function public.admin_list_moderation_queue(text) from public,anon;
grant execute on function public.admin_list_moderation_queue(text) to authenticated;

create or replace function public.admin_review_moderation_item(p_id uuid,p_status text,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_status not in ('pending','approved','rejected','escalated') then raise exception 'invalid_status'; end if;
  update public.moderation_queue set status=p_status,note=coalesce(p_note,note),reviewed_at=now(),reviewed_by=v_admin
  where id=p_id;
  if not found then raise exception 'not_found'; end if;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'moderation_review','moderation_queue',p_id::text,coalesce(p_note,'review'));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_review_moderation_item(uuid,text,text) from public,anon;
grant execute on function public.admin_review_moderation_item(uuid,text,text) to authenticated;
