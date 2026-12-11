-- Notification preferences: 3 channels x 3 categories per user.
create table if not exists public.user_notification_preferences(
  user_id uuid primary key references auth.users(id) on delete cascade,
  prefs jsonb not null default '{"likes":{"in_app":true,"email":false,"push":true},"matches":{"in_app":true,"email":true,"push":true},"chats":{"in_app":true,"email":false,"push":true},"transactions":{"in_app":true,"email":true,"push":false},"security":{"in_app":true,"email":true,"push":true}}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_notification_preferences enable row level security;
revoke all on public.user_notification_preferences from public, anon, authenticated;
grant select on public.user_notification_preferences to authenticated;
create policy notif_prefs_self on public.user_notification_preferences for select to authenticated using(user_id=auth.uid());

create or replace function public.get_my_notification_prefs()
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce((select prefs from public.user_notification_preferences where user_id=auth.uid()),
    '{"likes":{"in_app":true,"email":false,"push":true},"matches":{"in_app":true,"email":true,"push":true},"chats":{"in_app":true,"email":false,"push":true},"transactions":{"in_app":true,"email":true,"push":false},"security":{"in_app":true,"email":true,"push":true}}'::jsonb);
$$;
revoke all on function public.get_my_notification_prefs() from public, anon;
grant execute on function public.get_my_notification_prefs() to authenticated;

create or replace function public.save_my_notification_prefs(p_prefs jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.admin_has_any_role(array['super_admin']) and p_prefs is null then raise exception 'invalid_prefs'; end if;
  insert into public.user_notification_preferences(user_id,prefs,updated_at) values(auth.uid(),p_prefs,now())
  on conflict(user_id) do update set prefs=excluded.prefs, updated_at=now();
end; $$;
revoke all on function public.save_my_notification_prefs(jsonb) from public, anon;
grant execute on function public.save_my_notification_prefs(jsonb) to authenticated;
