-- Discovery visibility: users can hide their profile from public discovery.
alter table public.profiles add column if not exists hidden_from_discovery boolean not null default false;

-- The directory read filters out profiles hidden from discovery.
create or replace function public.get_my_visibility()
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce((select jsonb_build_object('hidden', p.hidden_from_discovery) from public.profiles p where p.id=auth.uid()), '{"hidden":false}'::jsonb);
$$;
revoke all on function public.get_my_visibility() from public, anon;
grant execute on function public.get_my_visibility() to authenticated;

create or replace function public.set_my_visibility(p_hidden boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.profiles set hidden_from_discovery=coalesce(p_hidden,false), updated_at=now() where id=auth.uid();
end; $$;
revoke all on function public.set_my_visibility(boolean) from public, anon;
grant execute on function public.set_my_visibility(boolean) to authenticated;
