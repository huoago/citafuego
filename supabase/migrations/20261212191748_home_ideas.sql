alter table public.contact_messages add column home_idea boolean not null default false,
  add column home_idea_public boolean not null default false,
  add column home_idea_actor text,
  add constraint home_idea_public_source check(not home_idea_public or home_idea);
create index home_idea_rate on public.contact_messages(home_idea_actor,created_at desc) where home_idea;
create index home_idea_public_feed on public.contact_messages(created_at desc) where home_idea_public;

create function public.submit_home_idea(p_actor text,p_body text)
returns text language plpgsql security definer set search_path='' as $$
declare cleaned text:=btrim(coalesce(p_body,''));
begin
  if coalesce(p_actor,'') !~ '^[0-9a-f]{64}$' or char_length(cleaned) not between 8 and 500 then return 'invalid'; end if;
  perform pg_advisory_xact_lock(7512,hashtext(p_actor));
  if exists(select 1 from public.contact_messages where home_idea and home_idea_actor=p_actor
    and body=cleaned and created_at>now()-interval '1 hour') then return 'sent'; end if;
  if (select count(*) from public.contact_messages where home_idea and home_idea_actor=p_actor
    and created_at>now()-interval '1 hour')>=3 then return 'limited'; end if;
  insert into public.contact_messages(subject,body,home_idea,home_idea_actor)
    values('Idea · Herramientas gratis',cleaned,true,p_actor);
  return 'sent';
end;
$$;

create function public.home_ideas_public()
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at desc),'[]'::jsonb) from (
    select id,body,created_at from public.contact_messages where home_idea_public order by created_at desc limit 5
  ) m;
$$;

create function public.admin_publish_home_idea(p_id uuid,p_visible boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.is_trust_admin(auth.uid()),false) then raise exception 'forbidden'; end if;
  update public.contact_messages set home_idea_public=p_visible where id=p_id and home_idea;
  return found;
end;
$$;

revoke all on function public.submit_home_idea(text,text),public.home_ideas_public(),public.admin_publish_home_idea(uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.submit_home_idea(text,text),public.home_ideas_public() to service_role;
grant execute on function public.admin_publish_home_idea(uuid,boolean) to authenticated;
