-- CitaFuego V3.1 — admin message center (contact form inbox + reply).
create table if not exists public.contact_messages(
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  subject text,
  body text,
  status text not null default 'open' check (status in ('open','replied','closed')),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create index if not exists contact_messages_created_idx on public.contact_messages(created_at desc);

-- public: submit a contact message (rate-limited by email)
create or replace function public.submit_contact_message(p_name text, p_email text, p_subject text, p_body text)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if char_length(coalesce(p_body,''))<1 or char_length(p_body)>2000 then raise exception 'invalid_body'; end if;
  if (select count(*)::int from public.contact_messages where email=p_email and created_at>now()-interval '10 minutes')>=5 then
    raise exception 'rate_limited';
  end if;
  insert into public.contact_messages(name,email,subject,body) values(nullif(trim(p_name),''),p_email,nullif(trim(p_subject),''),p_body);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.submit_contact_message(text,text,text,text) from public;
grant execute on function public.submit_contact_message(text,text,text,text) to public,anon,authenticated;

-- admin: list + mark replied
create or replace function public.admin_list_contact_messages(p_limit int default 100)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('messages',(select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at desc),'[]'::jsonb)
    from (select * from public.contact_messages order by created_at desc limit greatest(least(coalesce(p_limit,100),500),1)) m));
end; $$;
revoke all on function public.admin_list_contact_messages(int) from public,anon;
grant execute on function public.admin_list_contact_messages(int) to authenticated,service_role;

create or replace function public.admin_mark_contact_replied(p_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.contact_messages set status='replied', replied_at=now() where id=p_id;
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_mark_contact_replied(uuid) from public,anon;
grant execute on function public.admin_mark_contact_replied(uuid) to authenticated,service_role;
