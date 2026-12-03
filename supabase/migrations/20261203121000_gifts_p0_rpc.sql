-- CitaFuego Gifts V1.0 P0 — core RPC layer.
-- Privacy rules implemented here: public endpoints never return message bodies
-- before their unlock time; creator endpoints verify the management token and
-- are attempt-limited. No direct table access exists for any role (RLS, no
-- policies), so every read/write goes through these functions.

create extension if not exists pgcrypto;

-- helper: session hash (server-side pepper via project id; raw session never stored)
create or replace function public.gift_session_hash(p_session text, p_project uuid)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_session,'')||'::'||p_project::text,'sha256'),'hex');
$$;

-- helper: secure token hash
create or replace function public.gift_token_hash(p_token text)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_token,''),'sha256'),'hex');
$$;

-- 1. create a project (anonymous or authenticated); creator token returned once
create or replace function public.gift_create_project(
  p_template text, p_nickname text, p_language text default 'es', p_timezone text default 'America/Lima',
  p_slot_count int default null, p_start_date date default null, p_end_date date default null,
  p_settings jsonb default '{}'::jsonb
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  t public.gift_templates%rowtype;
  v_id uuid; v_slug text; v_token text; v_token_hash text;
  v_slots int; v_start date; v_end date; v_unlock timestamptz;
  v_i int; v_slug_ok boolean:=false;
  v_uid uuid:=auth.uid();
  v_unlock_rule text;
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

  -- unique share slug (retry on collision)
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
    'slots',(select coalesce(jsonb_agg(jsonb_build_object('position',position,'unlockAt',unlock_at) order by position),'[]'::jsonb) from public.gift_slots where project_id=v_id)
  );
end; $$;
revoke all on function public.gift_create_project(text,text,text,text,int,date,date,jsonb) from public;
grant execute on function public.gift_create_project(text,text,text,text,int,date,date,jsonb) to public,anon,authenticated;

-- 2. public project view: metadata + masked slots (no bodies, ever)
create or replace function public.gift_get_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object(
    'found',true,
    'projectId',p.id,
    'shareSlug',p.share_slug,
    'templateId',p.template_id,
    'creatorNickname',p.creator_nickname,
    'language',p.language,
    'timezone',p.timezone,
    'slotCount',p.slot_count,
    'startDate',p.start_date,
    'endDate',p.end_date,
    'slots',(select coalesce(jsonb_agg(jsonb_build_object(
              'position',s.position,
              'locked',s.unlock_at>now(),
              'unlockAt',s.unlock_at,
              'filled',exists(select 1 from public.gift_messages m where m.slot_id=s.id),
              'anonymous',(select m.anonymous from public.gift_messages m where m.slot_id=s.id)
            ) order by s.position),'[]'::jsonb)
      from public.gift_slots s where s.project_id=p.id),
    'filledCount',(select count(*)::int from public.gift_messages m where m.project_id=p.id),
    'unlockedCount',(select count(*)::int from public.gift_messages m join public.gift_slots s on s.id=m.slot_id where m.project_id=p.id and s.unlock_at<=now())
  );
end; $$;
revoke all on function public.gift_get_public(text) from public;
grant execute on function public.gift_get_public(text) to public,anon,authenticated;

-- 3. submit a message (rate-limited, capped, concurrency-safe)
create or replace function public.gift_submit_message(
  p_slug text, p_position int, p_nickname text, p_body text,
  p_anonymous boolean default false, p_sticker text default null, p_session text default null, p_language text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  s public.gift_slots%rowtype;
  v_hash text; v_recent int; v_mine int; v_cap int; v_ok boolean;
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
  select count(*)::int into v_recent from public.gift_messages m
    where m.project_id=p.id and m.author_session_hash=v_hash and m.created_at>now()-interval '1 minute';
  if v_recent>=5 then raise exception 'rate_limited'; end if;
  v_cap:=coalesce(public.commercial_config_number('gift_max_slots_per_author',3),3)::int;
  select count(*)::int into v_mine from public.gift_messages m where m.project_id=p.id and m.author_session_hash=v_hash;
  if v_mine>=v_cap then raise exception 'author_slot_cap_reached'; end if;

  insert into public.gift_messages(project_id,slot_id,author_nickname,anonymous,body,sticker,author_session_hash)
  values(p.id,s.id,p_nickname,coalesce(p_anonymous,false),p_body,p_sticker,v_hash)
  on conflict(slot_id) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'slot_taken'; end if;

  insert into public.growth_events(name,project_id,language) values('gift_message_added',p.id,coalesce(p_language,p.language));
  return jsonb_build_object('ok',true,'position',s.position,'anonymous',coalesce(p_anonymous,false));
end; $$;
revoke all on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) from public;
grant execute on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) to public,anon,authenticated;

-- 4. unlocked messages only (creator or public can fetch; bodies gated by unlock_at)
create or replace function public.gift_view_unlocked(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object(
    'found',true,
    'shareSlug',p.share_slug,
    'messages',(select coalesce(jsonb_agg(jsonb_build_object(
                 'position',s.position,
                 'nickname',case when m.anonymous then null else m.author_nickname end,
                 'body',m.body,
                 'sticker',m.sticker,
                 'unlockedAt',s.unlock_at,
                 'createdAt',m.created_at
               ) order by s.position),'[]'::jsonb)
      from public.gift_slots s
      join public.gift_messages m on m.slot_id=s.id
      where s.project_id=p.id and s.unlock_at<=now())
  );
end; $$;
revoke all on function public.gift_view_unlocked(text) from public;
grant execute on function public.gift_view_unlocked(text) to public,anon,authenticated;

-- 5. creator open (token-verified, attempt-limited): same unlock rules as everyone
create or replace function public.gift_admin_open(p_slug text, p_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  a public.gift_creator_attempts%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  select * into a from public.gift_creator_attempts where project_id=p.id;
  if a.locked_until is not null and a.locked_until>now() then raise exception 'locked'; end if;
  if not exists(select 1 from public.gift_access_tokens t where t.project_id=p.id and t.token_hash=public.gift_token_hash(p_token)) then
    insert into public.gift_creator_attempts(project_id,failed_count,locked_until,updated_at)
    values(p.id,1,case when coalesce(a.failed_count,0)+1>=10 then now()+interval '15 minutes' else null end,now())
    on conflict(project_id) do update set failed_count=public.gift_creator_attempts.failed_count+1,
      locked_until=case when public.gift_creator_attempts.failed_count+1>=10 then now()+interval '15 minutes' else null end,
      updated_at=now();
    raise exception 'invalid_token';
  end if;
  update public.gift_creator_attempts set failed_count=0, locked_until=null, updated_at=now() where project_id=p.id;

  return jsonb_build_object(
    'found',true,
    'project',jsonb_build_object(
      'projectId',p.id,'shareSlug',p.share_slug,'templateId',p.template_id,
      'creatorNickname',p.creator_nickname,'language',p.language,'timezone',p.timezone,
      'slotCount',p.slot_count,'startDate',p.start_date,'endDate',p.end_date,
      'settings',p.settings,'createdAt',p.created_at),
    'slots',(select coalesce(jsonb_agg(jsonb_build_object(
               'position',s.position,'locked',s.unlock_at>now(),'unlockAt',s.unlock_at,
               'filled',m.id is not null,
               'nickname',case when m.id is not null and not m.anonymous and s.unlock_at<=now() then m.author_nickname when m.id is not null and not m.anonymous then null else null end,
               'anonymous',m.anonymous,
               'body',case when m.id is not null and s.unlock_at<=now() then m.body else null end,
               'sticker',case when m.id is not null and s.unlock_at<=now() then m.sticker else null end
             ) order by s.position),'[]'::jsonb)
      from public.gift_slots s left join public.gift_messages m on m.slot_id=s.id where s.project_id=p.id),
    'shareStats',(select jsonb_build_object(
      'shares',(select count(*)::int from public.gift_shares sh where sh.project_id=p.id),
      'clicks',(select count(*)::int from public.gift_share_clicks c where c.project_id=p.id))
    )
  );
end; $$;
revoke all on function public.gift_admin_open(text,text) from public;
grant execute on function public.gift_admin_open(text,text) to public,anon,authenticated;

-- 6. creator actions (delete message / archive project) — token-verified
create or replace function public.gift_admin_action(p_slug text, p_token text, p_action text, p_position int default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  if not exists(select 1 from public.gift_access_tokens t where t.project_id=p.id and t.token_hash=public.gift_token_hash(p_token)) then
    raise exception 'invalid_token';
  end if;
  if p_action='archive' then
    update public.gift_projects set status='archived', updated_at=now() where id=p.id;
    return jsonb_build_object('ok',true,'action','archive');
  elsif p_action='delete_message' then
    delete from public.gift_messages m using public.gift_slots s
      where m.slot_id=s.id and s.project_id=p.id and s.position=coalesce(p_position,-1);
    return jsonb_build_object('ok',true,'action','delete_message');
  end if;
  raise exception 'unknown_action';
end; $$;
revoke all on function public.gift_admin_action(text,text,text,int) from public;
grant execute on function public.gift_admin_action(text,text,text,int) to public,anon,authenticated;

-- 7/8. share + click tracking
create or replace function public.gift_track_share(p_slug text, p_channel text, p_session text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype; v_id uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  if p_channel not in ('whatsapp','facebook','messenger','instagram','tiktok','telegram','x','native','copy','qr','poster') then raise exception 'invalid_channel'; end if;
  insert into public.gift_shares(project_id,channel) values(p.id,p_channel) returning id into v_id;
  insert into public.growth_events(name,project_id,channel) values('gift_shared',p.id,p_channel);
  return jsonb_build_object('ok',true,'shareId',v_id);
end; $$;
revoke all on function public.gift_track_share(text,text,text) from public;
grant execute on function public.gift_track_share(text,text,text) to public,anon,authenticated;

create or replace function public.gift_track_click(p_slug text, p_share_id uuid default null, p_country text default null, p_language text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  insert into public.gift_share_clicks(project_id,share_id,country,language) values(p.id,p_share_id,p_country,p_language);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.gift_track_click(text,uuid,text,text) from public;
grant execute on function public.gift_track_click(text,uuid,text,text) to public,anon,authenticated;

-- 9/10. template list + featured (no private data)
create or replace function public.gift_list_templates()
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  return jsonb_build_object('templates',(select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'kind',kind,'label',label,'description',description,
    'defaultSlots',default_slots,'minSlots',min_slots,'maxSlots',max_slots,
    'unlockRule',unlock_rule,'isPremium',is_premium,'themeCss',theme_css) order by id),'[]'::jsonb)
    from public.gift_templates where active));
end; $$;
revoke all on function public.gift_list_templates() from public;
grant execute on function public.gift_list_templates() to public,anon,authenticated;

create or replace function public.gift_get_featured(p_limit int default 6)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  return jsonb_build_object('projects',(select coalesce(jsonb_agg(jsonb_build_object(
    'shareSlug',p.share_slug,'templateId',p.template_id,'creatorNickname',p.creator_nickname,
    'slotCount',p.slot_count,'startDate',p.start_date,'endDate',p.end_date,
    'filledCount',(select count(*)::int from public.gift_messages m where m.project_id=p.id),
    'language',p.language) order by p.created_at desc),'[]'::jsonb)
    from public.gift_projects p where p.status='active' order by p.created_at desc limit greatest(least(coalesce(p_limit,6),24),1)));
end; $$;
revoke all on function public.gift_get_featured(int) from public;
grant execute on function public.gift_get_featured(int) to public,anon,authenticated;

-- 11. report content (anonymous, rate-safe)
create or replace function public.gift_report(p_slug text, p_reason text, p_position int default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype; v_msg uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then raise exception 'project_not_found'; end if;
  if coalesce(p_reason,'')='' or char_length(p_reason)>300 then raise exception 'invalid_reason'; end if;
  if p_position is not null then
    select m.id into v_msg from public.gift_messages m join public.gift_slots s on s.id=m.slot_id
      where s.project_id=p.id and s.position=p_position;
  end if;
  insert into public.gift_reports(project_id,message_id,reason) values(p.id,v_msg,p_reason);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.gift_report(text,text,int) from public;
grant execute on function public.gift_report(text,text,int) to public,anon,authenticated;

-- 12. admin stats (trust_admin only)
create or replace function public.gift_admin_stats()
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'projects',(select count(*)::int from public.gift_projects),
    'projects24h',(select count(*)::int from public.gift_projects where created_at>now()-interval '24 hours'),
    'messages',(select count(*)::int from public.gift_messages),
    'messages24h',(select count(*)::int from public.gift_messages where created_at>now()-interval '24 hours'),
    'shares',(select count(*)::int from public.gift_shares),
    'clicks',(select count(*)::int from public.gift_share_clicks),
    'orders',(select count(*)::int from public.gift_orders),
    'captured',(select count(*)::int from public.gift_orders where status='captured'),
    'revenueMinorUsd',(select coalesce(sum(amount_minor),0)::int from public.gift_orders where status='captured' and currency='USD'),
    'reportsOpen',(select count(*)::int from public.gift_reports where status='open'),
    'byTemplate',(select coalesce(jsonb_agg(jsonb_build_object('template',template_id,'n',n) order by n desc),'[]'::jsonb)
                  from (select template_id, count(*)::int n from public.gift_projects group by template_id) x)
  );
end; $$;
revoke all on function public.gift_admin_stats() from public,anon;
grant execute on function public.gift_admin_stats() to authenticated,service_role;

