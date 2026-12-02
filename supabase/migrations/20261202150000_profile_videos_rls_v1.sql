-- CitaFuego V1.1: profile_videos owner write policies.
-- The showcase migration created the table with only a SELECT policy, so the
-- app's video registration route (owner INSERT, status UPDATE) was blocked by
-- RLS. Additive fix.

drop policy if exists profile_videos_owner_insert on public.profile_videos;
create policy profile_videos_owner_insert on public.profile_videos
  for insert to authenticated with check (user_id=auth.uid());

drop policy if exists profile_videos_owner_update on public.profile_videos;
create policy profile_videos_owner_update on public.profile_videos
  for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
