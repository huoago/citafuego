-- Only match age bounds against an age the profile owner has chosen to publish.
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
        and (
          (p_age_min is null and p_age_max is null)
          or (
            p.show_age is true
            and (p_age_min is null or extract(year from age(current_date,up.birth_date))::int >= p_age_min)
            and (p_age_max is null or extract(year from age(current_date,up.birth_date))::int <= p_age_max)
          )
        )
        and (p_language is null or p_language=any(coalesce(p.languages,array['es']::text[])))
      order by 18 desc,p.display_name
      offset v_offset limit v_limit
    ) x
  );
end; $$;
