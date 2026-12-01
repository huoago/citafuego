-- CitaFuego phase 2: product consistency, moderation publication status,
-- privacy defaults and server-side module gates. Additive and idempotent.

-- ---------------------------------------------------------------------------
-- 1. Feature toggles: legacy dating modules OFF, showcase directory ON
-- ---------------------------------------------------------------------------
insert into public.feature_flags(key,enabled) values
  ('SWIPE_ENABLED',false),
  ('AI_MATCH_ENABLED',false),
  ('CHAT_ENABLED',false),
  ('VIDEO_CALLS_ENABLED',false),
  ('SHOWCASE_DIRECTORY_ENABLED',true),
  ('VIDEO_UPLOAD_ENABLED',false),
  ('PAID_BOOST_ENABLED',false),
  ('REFERRAL_BOOST_ENABLED',false)
on conflict(key) do update set enabled=excluded.enabled;

create or replace function public.get_module_toggle(p_key text)
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select f.enabled from public.feature_flags f where f.key=p_key),false);
$$;
revoke all on function public.get_module_toggle(text) from public;
grant execute on function public.get_module_toggle(text) to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 2. Privacy defaults: new profiles opt out of public region and age
-- ---------------------------------------------------------------------------
alter table public.profiles alter column show_age set default false;
alter table public.profiles alter column show_city set default false;
alter table public.profiles alter column show_district set default false;

-- ---------------------------------------------------------------------------
-- 3. Directory publication status + content versioning
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists directory_status text not null default 'pending'
  check (directory_status in ('pending','approved','rejected','hidden'));
alter table public.profiles
  add column if not exists directory_reviewed_at timestamptz;
alter table public.profiles
  add column if not exists directory_version integer not null default 0;
create index if not exists profiles_directory_status_idx on public.profiles(directory_status) where directory_status='pending';

create or replace function public.mark_profile_pending(p_user uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.profiles
  set directory_status='pending', directory_version=directory_version+1
  where id=p_user and directory_status='approved';
end; $$;
revoke all on function public.mark_profile_pending(uuid) from public,anon;

create or replace function public.trg_profile_needs_review() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.directory_status='approved' and (
    new.display_name is distinct from old.display_name
    or coalesce(new.bio,'') is distinct from coalesce(old.bio,'')
    or coalesce(new.city,'') is distinct from coalesce(old.city,'')
    or coalesce(new.district,'') is distinct from coalesce(old.district,'')
    or coalesce(new.occupation,'') is distinct from coalesce(old.occupation,'')
    or new.languages is distinct from old.languages
  ) then
    new.directory_status:='pending';
    new.directory_version:=new.directory_version+1;
  end if;
  return new;
end; $$;

drop trigger if exists trg_profile_needs_review on public.profiles;
create trigger trg_profile_needs_review
before update of display_name,bio,city,district,occupation,languages on public.profiles
for each row execute function public.trg_profile_needs_review();

create or replace function public.trg_media_needs_review() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  perform public.mark_profile_pending(new.user_id);
  return new;
end; $$;

drop trigger if exists trg_photos_needs_review on public.profile_photos;
create trigger trg_photos_needs_review
after insert or update of storage_path,status on public.profile_photos
for each row execute function public.trg_media_needs_review();

drop trigger if exists trg_interests_needs_review on public.profile_interests;
create trigger trg_interests_needs_review
after insert or delete on public.profile_interests
for each row execute function public.trg_media_needs_review();

drop trigger if exists trg_videos_needs_review on public.profile_videos;
create trigger trg_videos_needs_review
after insert or update of status on public.profile_videos
for each row execute function public.trg_media_needs_review();

-- ---------------------------------------------------------------------------
-- 4. Directory RPCs: review-gated, privacy-correct filters and popular sort
-- ---------------------------------------------------------------------------

create or replace function public.is_profile_publicly_visible(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1 from public.profiles p
    where p.id=p_user and p.status='active' and p.public_visibility='public'
      and p.directory_status='approved'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
$$;
revoke all on function public.is_profile_publicly_visible(uuid) from public;
grant execute on function public.is_profile_publicly_visible(uuid) to anon,authenticated;

-- Signed URLs are produced by the application layer via the storage API
-- (storage.createSignedUrls); this project's storage schema has no
-- storage.create_signed_url SQL function, so this helper returns the raw path.

create or replace function public.public_profile_photo_url(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select photo.storage_path
  from public.profile_photos photo
  where photo.user_id=p_user and photo.status='approved' and photo.recommendation_status='eligible'
    and exists(select 1 from public.profiles p where p.id=p_user and p.directory_status='approved')
  order by photo.is_primary desc,photo.position asc,photo.created_at asc
  limit 1;
$$;
revoke all on function public.public_profile_photo_url(uuid) from public;
grant execute on function public.public_profile_photo_url(uuid) to anon,authenticated;

create or replace function public.get_public_profiles_page(
  p_city text default null,
  p_district text default null,
  p_query text default null,
  p_verified boolean default false,
  p_has_photo boolean default false,
  p_sort text default 'recommended',
  p_offset integer default 0,
  p_limit integer default 24,
  p_age_min integer default null,
  p_age_max integer default null,
  p_language text default null,
  p_has_video boolean default false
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
        case when p.languages is null then '{}'::text[] else p.languages end as languages,
        photo.storage_path is not null as has_photo,
        public.public_profile_photo_url(p.id) as photo_url,
        (select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status='approved') as photo_count,
        exists(select 1 from public.profile_videos v where v.user_id=p.id and v.status='approved') as has_video,
        p.verification_badge as verified,
        case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false
             else public.boost_weight_for_user(p.id)>1 end as is_boosted,
        p.updated_at,
        p.directory_version,
        case
          when coalesce(p_sort,'recommended')='newest' then extract(epoch from p.created_at)::numeric
          when coalesce(p_sort,'recommended')='updated' then extract(epoch from p.updated_at)::numeric
          when coalesce(p_sort,'recommended')='verified' then case when p.verification_badge then 1e10 else 0 end::numeric
          when coalesce(p_sort,'recommended')='popular' then
            (case when to_regclass('public.profile_impressions') is null then 0 else
               (select count(*)::numeric from public.profile_impressions i where i.profile_user_id=p.id and i.occurred_at>now()-interval '7 days') end)
            + (case when to_regclass('public.profile_visits') is null then 0 else
               (select count(*)::numeric from public.profile_visits v where v.profile_user_id=p.id and v.occurred_at>now()-interval '7 days') end)
            + (select count(*)::numeric from public.profile_favorites f where f.profile_id=p.id)*2
            + (select count(*)::numeric from public.social_follows f where f.followed_id=p.id)*2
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
        and p.directory_status='approved'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
        and (p_city is null or (p.show_city and lower(p.city)=lower(trim(p_city))))
        and (p_district is null or (p.show_district and lower(p.district)=lower(trim(p_district))))
        and (p_query is null
             or p.display_name ilike '%'||trim(p_query)||'%'
             or coalesce(p.bio,'') ilike '%'||trim(p_query)||'%'
             or (p.show_district and coalesce(p.district,'') ilike '%'||trim(p_query)||'%'))
        and (not p_verified or p.verification_badge)
        and (not p_has_photo or photo.storage_path is not null)
        and (not p_has_video or exists(select 1 from public.profile_videos v where v.user_id=p.id and v.status='approved'))
        and (p_age_min is null or extract(year from age(current_date,up.birth_date))::int>=p_age_min)
        and (p_age_max is null or extract(year from age(current_date,up.birth_date))::int<=p_age_max)
        and (p_language is null or p_language=any(coalesce(p.languages,array['es']::text[])))
      order by 18 desc,p.display_name
      offset v_offset limit v_limit
    ) x
  );
end; $$;
revoke all on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean) from public;
grant execute on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean) to anon,authenticated;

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
  where p.id=v_user and p.directory_status='approved';
  return v_result;
end; $$;
revoke all on function public.get_public_profile_showcase(text) from public;
grant execute on function public.get_public_profile_showcase(text) to anon,authenticated;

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
    where f.user_id=u and p.status='active' and p.public_visibility='public' and p.directory_status='approved'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
end; $$;
revoke all on function public.get_my_profile_favorites() from public,anon;
grant execute on function public.get_my_profile_favorites() to authenticated;

create or replace function public.public_profile_counts_by_city()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object('city',city,'district',coalesce(district,''),'count',total) order by total desc),'[]'::jsonb)
    from (
      select p.city, case when p.show_district then p.district else '' end as district, count(*)::int as total
      from public.profiles p
      where p.status='active' and p.public_visibility='public' and p.directory_status='approved'
        and p.show_city
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
      group by p.city, case when p.show_district then p.district else '' end
    ) x
  );
end; $$;
revoke all on function public.public_profile_counts_by_city() from public;
grant execute on function public.public_profile_counts_by_city() to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 5. Admin directory review (closed loop)
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_pending_videos()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',v.id,'userId',v.user_id,'displayName',p.display_name,'storagePath',v.storage_path,
      'status',v.status,'createdAt',v.created_at
    ) order by v.created_at asc),'[]'::jsonb)
    from public.profile_videos v join public.profiles p on p.id=v.user_id
    where v.status='pending'
  );
end; $$;
revoke all on function public.admin_list_pending_videos() from public,anon;
grant execute on function public.admin_list_pending_videos() to authenticated;
create or replace function public.admin_get_directory_queue(p_status text default 'pending')
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'displayName',p.display_name,'handle',public.profile_handle_for(p.id),
      'city',p.city,'district',p.district,'bio',left(coalesce(p.bio,''),160),
      'status',p.directory_status,'version',p.directory_version,
      'photos',(select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status in ('approved','pending')),
      'reviewedAt',p.directory_reviewed_at
    ) order by p.directory_reviewed_at nulls first),'[]'::jsonb)
    from public.profiles p
    where p.directory_status=coalesce(p_status,'pending') and p.status='active'
    order by p.updated_at desc
    limit 200
  );
end; $$;
revoke all on function public.admin_get_directory_queue(text) from public,anon;
grant execute on function public.admin_get_directory_queue(text) to authenticated;

create or replace function public.admin_set_directory_status(p_user uuid,p_status text,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_status not in ('pending','approved','rejected','hidden') then raise exception 'invalid_status'; end if;
  update public.profiles
  set directory_status=p_status, directory_reviewed_at=now(), directory_version=directory_version+1
  where id=p_user;
  if not found then raise exception 'not_found'; end if;
  insert into public.moderation_queue(user_id,kind,ref_id,status,note,reviewed_at,reviewed_by)
  values(p_user,'profile_text',p_user::text,p_status,coalesce(p_note,'directory review'),now(),v_admin);
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'directory_status','profile',p_user::text,coalesce(p_note,'directory review'));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_set_directory_status(uuid,text,text) from public,anon;
grant execute on function public.admin_set_directory_status(uuid,text,text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5b. Owner-updatable visibility columns
-- ---------------------------------------------------------------------------
-- profiles uses column-level grants for authenticated (no table-level UPDATE),
-- so the new visibility columns must be granted explicitly. Admin-owned columns
-- (directory_status, directory_version, directory_reviewed_at, status,
-- verification_badge, profile_completion) remain outside any user grant.

grant update(public_visibility, public_index_enabled, show_age, show_city, show_district)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Storage read policies for the public directory (signed URLs)
-- ---------------------------------------------------------------------------
-- The app signs photo/video URLs through the storage API with the viewer's own
-- credentials (anon or authenticated). Anonymous visitors therefore need a
-- narrow SELECT policy: only approved, recommendation-eligible photos (or
-- approved videos) of active profiles whose directory publication is approved
-- and visible to the public. Paths stay private: nothing else is readable by
-- anon, and no other profile's media is exposed.
--
-- The policy expression references public.profile_photos/profiles, which anon
-- has no column privileges on, so the check lives in a SECURITY DEFINER helper
-- that the policy calls with the object path.

create or replace function public.can_anon_view_approved_media(p_bucket text, p_path text)
returns boolean language sql stable security definer set search_path=public as $$
  select case
    when p_bucket='profile-photos' then exists(
      select 1 from public.profile_photos ph
      join public.profiles p on p.id=ph.user_id
      where ph.storage_path=p_path
        and ph.status='approved'
        and ph.recommendation_status='eligible'
        and p.status='active'
        and p.public_visibility='public'
        and p.directory_status='approved'
    )
    when p_bucket='profile-videos' then exists(
      select 1 from public.profile_videos v
      join public.profiles p on p.id=v.user_id
      where v.storage_path=p_path
        and v.status='approved'
        and p.status='active'
        and p.public_visibility='public'
        and p.directory_status='approved'
    )
    else false
  end;
$$;
revoke all on function public.can_anon_view_approved_media(text,text) from public;
grant execute on function public.can_anon_view_approved_media(text,text) to anon,authenticated;

do $$ begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists profile_photos_anon_select_approved on storage.objects;
    create policy profile_photos_anon_select_approved on storage.objects
      for select to anon using (
        bucket_id='profile-photos'
        and public.can_anon_view_approved_media('profile-photos', storage.objects.name)
      );

    drop policy if exists profile_videos_anon_select_approved on storage.objects;
    create policy profile_videos_anon_select_approved on storage.objects
      for select to anon using (
        bucket_id='profile-videos'
        and public.can_anon_view_approved_media('profile-videos', storage.objects.name)
      );
  end if;
end $$;
