create table if not exists public.gift_sponsor_slots (
  slot text primary key check (slot in ('amigo-secreto','sorteador-de-nombres','crear','ruleta-de-nombres','tarjetas-navidenas','cumpleanos')),
  draft jsonb,
  published jsonb,
  updated_at timestamptz not null default now()
);
alter table public.gift_sponsor_slots enable row level security;
revoke all on public.gift_sponsor_slots from public, anon, authenticated;

insert into public.gift_sponsor_slots(slot) values
  ('amigo-secreto'),('sorteador-de-nombres'),('crear'),('ruleta-de-nombres'),('tarjetas-navidenas'),('cumpleanos')
on conflict(slot) do nothing;

create or replace function public.gift_public_sponsor(p_slot text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select s.published from public.gift_sponsor_slots s
  where s.slot = p_slot and exists(
    select 1 from public.feature_flags f where f.key='ADS_ENABLED' and f.enabled=true
  );
$$;
revoke all on function public.gift_public_sponsor(text) from public, anon, authenticated;
grant execute on function public.gift_public_sponsor(text) to anon,authenticated;

create or replace function public.admin_gift_sponsor_list()
returns table(slot text, draft jsonb, published jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_has_any_role(array['super_admin','finance']) then raise exception 'forbidden' using errcode='42501'; end if;
  return query select s.slot, s.draft, s.published from public.gift_sponsor_slots s order by s.slot;
end;
$$;
revoke all on function public.admin_gift_sponsor_list() from public, anon, authenticated;
grant execute on function public.admin_gift_sponsor_list() to authenticated;

create or replace function public.admin_gift_sponsor_update(p_slot text,p_action text,p_headline text,p_body text,p_url text)
returns void language plpgsql security definer set search_path = '' as $$
declare item public.gift_sponsor_slots%rowtype;
begin
  if not public.admin_has_any_role(array['super_admin','finance']) then raise exception 'forbidden' using errcode='42501'; end if;
  select * into item from public.gift_sponsor_slots s where s.slot=p_slot for update;
  if not found then raise exception 'unknown_slot'; end if;
  if p_action in ('save','publish') then
    if char_length(btrim(coalesce(p_headline,''))) not between 3 and 100
      or char_length(coalesce(p_body,''))>260 or char_length(coalesce(p_url,'')) not between 10 and 500
      or p_url !~ '^https://[A-Za-z0-9.-]+([/?#][^[:space:]]*)?$' then raise exception 'invalid_ad'; end if;
    update public.gift_sponsor_slots
      set draft=jsonb_build_object('headline',btrim(p_headline),'body',coalesce(btrim(p_body),''),'url',p_url), updated_at=now()
      where slot=p_slot;
    if p_action='publish' then update public.gift_sponsor_slots set published=draft where slot=p_slot; end if;
  elsif p_action='unpublish' then
    update public.gift_sponsor_slots set published=null,updated_at=now() where slot=p_slot;
  else raise exception 'invalid_action'; end if;
  insert into public.admin_audit_log(admin_user_id,action,object_type,object_id,reason,before_summary,after_summary)
  values(auth.uid(),'gift_sponsor_'||p_action,'gift_sponsor_slot',p_slot,'Gifts advertising placement',
    jsonb_build_object('published',item.published is not null),jsonb_build_object('action',p_action));
end;
$$;
revoke all on function public.admin_gift_sponsor_update(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.admin_gift_sponsor_update(text,text,text,text,text) to authenticated;
