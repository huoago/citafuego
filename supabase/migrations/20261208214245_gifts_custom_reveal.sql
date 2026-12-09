CREATE OR REPLACE FUNCTION public.gift_create_project(p_template text, p_nickname text, p_language text DEFAULT 'es'::text, p_timezone text DEFAULT 'America/Lima'::text, p_slot_count integer DEFAULT NULL::integer, p_start_date date DEFAULT NULL::date, p_end_date date DEFAULT NULL::date, p_settings jsonb DEFAULT '{}'::jsonb, p_session text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
  if v_unlock_rule='custom' and p_end_date is not null and (
    p_end_date<>v_start or p_end_date<(now() at time zone p_timezone)::date
  ) then raise exception 'invalid_reveal_date'; end if;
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
    elsif v_unlock_rule='custom' and p_end_date is not null then
      v_unlock:=(v_end::timestamp at time zone p_timezone);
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
end; $function$;
