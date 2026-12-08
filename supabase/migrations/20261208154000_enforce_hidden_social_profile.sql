CREATE OR REPLACE FUNCTION public.can_view_social_profile(p_target uuid, p_viewer uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p_viewer is not null and (
    p_target = p_viewer or (
      exists (
        select 1 from public.profiles p
        where p.id = p_target and p.status = 'active'
          and p.public_visibility in ('public', 'authenticated')
      )
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = p_target and b.blocked_id = p_viewer)
           or (b.blocker_id = p_viewer and b.blocked_id = p_target)
      )
      and not exists (
        select 1 from public.sanctions s
        where s.user_id = p_target and s.active and s.type in ('suspension', 'ban')
      )
    )
  );
$function$;

CREATE OR REPLACE FUNCTION public.get_social_profile_bundle(p_target uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  u uuid := auth.uid();
  result jsonb;
begin
  if u is null or not public.can_view_social_profile(p_target,u) then
    raise exception 'profile_unavailable';
  end if;

  select jsonb_build_object(
    'profile',jsonb_build_object(
      'id',p.id,
      'displayName',p.display_name,
      'bio',p.bio,
      'genderIdentity',p.gender_identity,
      'city',case when p.id = u or p.show_city then p.city else null end,
      'district',case when p.id = u or p.show_district then p.district else null end,
      'countryCode',p.country_code,
      'languages',p.languages,
      'intent',p.intent,
      'occupation',p.occupation,
      'heightCm',p.height_cm,
      'verified',p.verification_badge,
      'lastActiveAt',p.last_active_at
    ),
    'handle',h.handle,
    'followers',(select count(*) from public.social_follows f where f.followed_id=p_target),
    'following',(select count(*) from public.social_follows f where f.follower_id=p_target),
    'viewerFollows',exists(select 1 from public.social_follows f where f.follower_id=u and f.followed_id=p_target),
    'followsViewer',exists(select 1 from public.social_follows f where f.follower_id=p_target and f.followed_id=u),
    'isMatch',public.is_blog_friend(p_target,u),
    'whatsapp',null::text,
    'prompts',coalesce((
      select jsonb_agg(jsonb_build_object('slot',pp.slot,'promptKey',pp.prompt_key,'answer',pp.answer) order by pp.slot)
      from public.profile_prompts pp where pp.user_id=p_target
    ),'[]'::jsonb),
    'photos',coalesce((
      select jsonb_agg(jsonb_build_object('id',ph.id,'path',ph.storage_path,'position',ph.position,'primary',ph.is_primary) order by ph.is_primary desc,ph.position)
      from public.profile_photos ph where ph.user_id=p_target and ph.status='approved'
    ),'[]'::jsonb),
    'activeStories',(select count(*) from public.stories s where s.author_id=p_target and s.status='active' and s.expires_at>now() and public.can_view_story(s.id,u))
  ) into result
  from public.profiles p
  left join public.social_handles h on h.user_id=p.id
  where p.id=p_target;

  return result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_identity_details(p_user uuid)
 RETURNS TABLE(pronouns text, sexual_orientations text[], relationship_styles text[], desires text[], languages text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  u uuid := auth.uid();
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if not public.can_view_social_profile(p_user,u) then return; end if;
  return query
    select d.pronouns,d.sexual_orientations,d.relationship_styles,d.desires,d.languages
    from public.profile_identity_details d
    where d.user_id = p_user and (d.user_id = u or d.show_on_profile);
end;
$function$;

-- Signed-in profile photos follow profile visibility and moderation.
create or replace function public.can_read_visible_profile_photo(p_path text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profile_photos photo
    where photo.storage_path = p_path
      and photo.status = 'approved'
      and public.can_view_social_profile(photo.user_id, (select auth.uid()))
  );
$$;
revoke all on function public.can_read_visible_profile_photo(text) from public, anon;
grant execute on function public.can_read_visible_profile_photo(text) to authenticated;

alter policy profile_photo_owner_select on storage.objects using (
  bucket_id = 'profile-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.is_trust_admin((select auth.uid()))
    or public.can_read_visible_profile_photo(name)
  )
);
