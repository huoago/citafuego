-- CitaFuego V1.1 growth metrics for the admin command center.
-- Additive; creates one admin-only RPC. No user data is exposed.

create or replace function public.admin_get_growth_metrics()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_result jsonb;
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    -- real growth
    'registrations', jsonb_build_object(
      'new24h',(select count(*) from auth.users where created_at>now()-interval '24 hours'),
      'new7d',(select count(*) from auth.users where created_at>now()-interval '7 days'),
      'new30d',(select count(*) from auth.users where created_at>now()-interval '30 days'),
      'total',(select count(*) from auth.users)
    ),
    -- effective public profiles (review-gated directory)
    'directory', jsonb_build_object(
      'approvedPublic',(select count(*) from public.profiles p where p.status='active' and p.public_visibility='public' and p.directory_status='approved'),
      'pendingReview',(select count(*) from public.profiles p where p.status='active' and p.directory_status='pending'),
      'hiddenOrRejected',(select count(*) from public.profiles p where p.directory_status in ('hidden','rejected')),
      'withApprovedPhoto',(select count(*) from public.profile_photos ph where ph.status='approved')
    ),
    -- real visits / impressions (verified counters)
    'traffic', jsonb_build_object(
      'impressions7d',(select count(*) from public.profile_impressions where created_at>now()-interval '7 days'),
      'impressions30d',(select count(*) from public.profile_impressions where created_at>now()-interval '30 days'),
      'visits7d',(select count(*) from public.profile_visits where created_at>now()-interval '7 days'),
      'visits30d',(select count(*) from public.profile_visits where created_at>now()-interval '30 days'),
      'favoritesTotal',(select count(*) from public.profile_favorites)
    ),
    -- moderation
    'moderation', jsonb_build_object(
      'pendingPhotos',(select count(*) from public.profile_photos where status='pending'),
      'pendingVideos',(select count(*) from public.profile_videos where status='pending'),
      'queuePending',(select count(*) from public.moderation_queue where status='pending'),
      'openReports',(select count(*) from public.reports where status='open')
    ),
    -- boost / referral operations
    'boost', jsonb_build_object(
      'activeEntitlements',(select count(*) from public.boost_entitlements where status='active' and ends_at>now()),
      'referralPending',(select count(*) from public.referrals where status='pending'),
      'referralQualified30d',(select count(*) from public.referrals where status='qualified' and qualified_at>now()-interval '30 days')
    ),
    -- payments (production charging stays closed until approved)
    'payments', jsonb_build_object(
      'orders30d',(select count(*) from public.payment_orders where created_at>now()-interval '30 days'),
      'captured30d',(select count(*) from public.payment_orders where status='captured' and created_at>now()-interval '30 days')
    ),
    'generatedAt', now()
  ) into v_result;
  return v_result;
end; $$;
revoke all on function public.admin_get_growth_metrics() from public,anon;
grant execute on function public.admin_get_growth_metrics() to authenticated,service_role;
