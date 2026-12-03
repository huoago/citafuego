-- CitaFuego Gifts P1 — free referral rewards (gift-scoped only), v2 design.
-- Cross-project session matching uses a global session hash (no personal data).

create table if not exists public.gift_referrals(
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.gift_projects(id) on delete cascade,
  target_project_id uuid not null references public.gift_projects(id) on delete cascade,
  session_global_hash text not null,
  status text not null default 'granted' check (status in ('granted','revoked')),
  created_at timestamptz not null default now(),
  unique(source_project_id,target_project_id)
);
alter table public.gift_referrals enable row level security;
create index if not exists gift_referrals_source_idx on public.gift_referrals(source_project_id);

create table if not exists public.gift_rewards(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  kind text not null check (kind in ('premium_stickers','golden_trim','extra_theme')),
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now()
);
alter table public.gift_rewards enable row level security;
create index if not exists gift_rewards_project_idx on public.gift_rewards(project_id);

-- global session hash (same session across projects; raw session never stored)
create or replace function public.gift_session_global(p_session text)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_session,'')||'::cf-global','sha256'),'hex');
$$;

-- message table gains a global session column for cross-project attribution
alter table public.gift_messages add column if not exists author_session_global text;

-- submit stores both hashes
create or replace function public.gift_submit_message(
  p_slug text, p_position int, p_nickname text, p_body text,
  p_anonymous boolean default false, p_sticker text default null, p_session text default null, p_language text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  s public.gift_slots%rowtype;
  v_hash text; v_global text; v_recent int; v_mine int; v_cap int;
  v_id uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  if coalesce(p_session,'')='' then raise exception 'session_required'; end if;
  if p_nickname is null or char_length(p_nickname)<1 or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_body is null or char_length(p_body)<1 or char_length(p_body)>200 then raise exception 'invalid_body'; end if;
  if p_sticker is not null and char_length(p_sticker)>24 then raise exception 'invalid_sticker'; end if;

  select * into s from public.gift_slots where project_id=p.id and position=p_position;
  if not found then raise exception 'slot_not_found'; end if;
  if exists(select 1 from public.gift_messages where slot_id=s.id) then raise exception 'slot_taken'; end if;

  v_hash:=public.gift_session_hash(p_session,p.id);
  v_global:=public.gift_session_global(p_session);
  select count(*)::int into v_recent from public.gift_messages m
    where m.project_id=p.id and m.author_session_hash=v_hash and m.created_at>now()-interval '1 minute';
  if v_recent>=5 then raise exception 'rate_limited'; end if;
  v_cap:=coalesce(public.commercial_config_number('gift_max_slots_per_author',3),3)::int;
  select count(*)::int into v_mine from public.gift_messages m where m.project_id=p.id and m.author_session_hash=v_hash;
  if v_mine>=v_cap then raise exception 'author_slot_cap_reached'; end if;

  insert into public.gift_messages(project_id,slot_id,author_nickname,anonymous,body,sticker,author_session_hash,author_session_global)
  values(p.id,s.id,p_nickname,coalesce(p_anonymous,false),p_body,p_sticker,v_hash,v_global)
  on conflict(slot_id) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'slot_taken'; end if;

  insert into public.growth_events(name,project_id,language) values('gift_message_added',p.id,coalesce(p_language,p.language));
  return jsonb_build_object('ok',true,'position',s.position,'anonymous',coalesce(p_anonymous,false));
end; $$;
revoke all on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) from public;
grant execute on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) to public,anon,authenticated;

-- reward scan after creation: the creating session contributed to other
-- projects → those projects earn one free reward each (capped by scan limit).
create or replace function public.gift_reward_scan(p_session text, p_target uuid)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  v_global text;
  v_source uuid;
  v_reward text;
  v_grants int:=0;
begin
  if coalesce(p_session,'')='' then return jsonb_build_object('ok',false); end if;
  if not public.commercial_config_boolean('gift_referral_reward_enabled',true) then return jsonb_build_object('ok',false,'disabled',true); end if;
  v_global:=public.gift_session_global(p_session);
  v_reward:=coalesce((select value->>0 from public.commercial_config where key='gift_referral_reward'),'premium_stickers');
  for v_source in
    select distinct m.project_id,
      (select max(m2.created_at) from public.gift_messages m2 where m2.project_id=m.project_id) as last_at
    from public.gift_messages m
    where m.author_session_global=v_global
      and m.project_id<>p_target
      and exists(select 1 from public.gift_projects p2 where p2.id=m.project_id and p2.status='active')
    order by last_at desc
    limit 3
  loop
    insert into public.gift_referrals(source_project_id,target_project_id,session_global_hash)
    values(v_source,p_target,v_global)
    on conflict(source_project_id,target_project_id) do nothing;
    if found then
      insert into public.gift_rewards(project_id,kind) values(v_source,v_reward) on conflict do nothing;
      insert into public.growth_events(name,project_id) values('gift_reward_granted',v_source);
      v_grants:=v_grants+1;
    end if;
  end loop;
  return jsonb_build_object('ok',true,'grants',v_grants,'reward',v_reward);
end; $$;
revoke all on function public.gift_reward_scan(text,uuid) from public;
grant execute on function public.gift_reward_scan(text,uuid) to public,anon,authenticated;

-- create accepts the session and runs the reward scan
create or replace function public.gift_create_project(
  p_template text, p_nickname text, p_language text default 'es', p_timezone text default 'America/Lima',
  p_slot_count int default null, p_start_date date default null, p_end_date date default null,
  p_settings jsonb default '{}'::jsonb, p_session text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  t public.gift_templates%rowtype;
  v_id uuid; v_slug text; v_token text; v_token_hash text;
  v_slots int; v_start date; v_end date; v_unlock timestamptz;
  v_i int; v_slug_ok boolean:=false;
  v_uid uuid:=auth.uid();
  v_unlock_rule text;
  v_reward jsonb;
begin
  select * into t from public.gift_templates where id=p_template and active;
  if not found then raise exception 'template_not_found'; end if;
  if coalesce(p_nickname,'')='' or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_language not in ('es','en','pt','zh') then raise exception 'invalid_language'; end if;

  v_slots:=coalesce(p_slot_count,t.default_slots);
  if v_slots<t.min_slots or v_slots>t.max_slots then raise exception 'invalid_slot_count'; end if;

  v_unlock_rule:=t.unlock_rule;
  if p_start_date is null then v_start:=current_date; else v_start:=p_start_date; end if;
  if v_start>current_date+interval '370 days' then raise exception 'start_too_far'; end if;
  v_end:=coalesce(p_end_date,(v_start+(v_slots-1))::date);

  v_id:=gen_random_uuid();
  v_token:=encode(gen_random_bytes(24),'hex');
  v_token_hash:=public.gift_token_hash(v_token);

  loop
    v_slug:=lower(substr(encode(digest(v_id::text||v_token,'sha256'),'hex'),1,10));
    v_slug_ok:=not exists(select 1 from public.gift_projects where share_slug=v_slug);
    exit when v_slug_ok;
  end loop;

  insert into public.gift_projects(id,template_id,creator_nickname,language,timezone,slot_count,start_date,end_date,share_slug,creator_token_hash,creator_user_id,settings)
  values(v_id,p_template,p_nickname,p_language,p_timezone,v_slots,v_start,v_end,v_slug,v_token_hash,case when v_uid is not null then v_uid else null end,coalesce(p_settings,'{}'::jsonb));

  insert into public.gift_access_tokens(project_id,token_hash,role)
  values(v_id,v_token_hash,'creator');

  for v_i in 1..v_slots loop
    if v_unlock_rule='instant' then
      v_unlock:=now()-interval '1 second';
    else
      v_unlock:=((v_start+(v_i-1))::timestamp at time zone p_timezone);
    end if;
    insert into public.gift_slots(project_id,position,unlock_at) values(v_id,v_i,v_unlock);
  end loop;

  insert into public.growth_events(name,project_id,language) values('gift_created',v_id,p_language);

  v_reward:=jsonb_build_object('ok',false);
  if coalesce(p_session,'')<>'' then
    v_reward:=public.gift_reward_scan(p_session,v_id);
  end if;

  return jsonb_build_object(
    'ok',true,
    'projectId',v_id,
    'shareSlug',v_slug,
    'shareUrl','/gifts/s/'||v_slug,
    'creatorToken',v_token,
    'templateId',p_template,
    'slotCount',v_slots,
    'startDate',v_start,
    'endDate',v_end,
    'reward',v_reward,
    'slots',(select coalesce(jsonb_agg(jsonb_build_object('position',position,'unlockAt',unlock_at) order by position),'[]'::jsonb) from public.gift_slots where project_id=v_id)
  );
end; $$;
revoke all on function public.gift_create_project(text,text,text,text,int,date,date,jsonb,text) from public;
grant execute on function public.gift_create_project(text,text,text,text,int,date,date,jsonb,text) to public,anon,authenticated;
drop function if exists public.gift_create_project(text,text,text,text,int,date,date,jsonb);

-- rewards listing for a project (public: kinds only, no personal data)
create or replace function public.gift_get_rewards(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'rewards',(select coalesce(jsonb_agg(jsonb_build_object('kind',r.kind,'createdAt',r.created_at) order by r.created_at desc),'[]'::jsonb)
    from public.gift_rewards r where r.project_id=p.id and r.status='active'));
end; $$;
revoke all on function public.gift_get_rewards(text) from public;
grant execute on function public.gift_get_rewards(text) to public,anon,authenticated;

do $$ begin
  insert into public.commercial_config(key,value) values('gift_referral_reward',to_jsonb('premium_stickers'::text)) on conflict(key) do nothing;
  insert into public.commercial_config(key,value) values('gift_referral_reward_enabled',to_jsonb(true)) on conflict(key) do nothing;
end $$;
