-- Temporary free operation. Existing purchases, ownership and reconciliation remain intact.
create or replace function public.site_free_access_enabled()
returns boolean language sql immutable set search_path=public as $$
  select true;
$$;

CREATE OR REPLACE FUNCTION public.has_premium_tier(p_min_tier text DEFAULT 'plus'::text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select (public.site_free_access_enabled() and auth.uid() is not null and p_min_tier in ('plus','gold')) or exists(select 1 from public.subscriptions s where s.user_id=auth.uid() and s.status in ('trialing','active') and (s.current_period_end is null or s.current_period_end>now()) and (s.product_id='fuego_gold' or (p_min_tier='plus' and s.product_id='fuego_plus')));
$function$;

CREATE OR REPLACE FUNCTION public.perform_interaction(p_to_user uuid, p_action public.interaction_action)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_from uuid:=auth.uid(); v_today_count integer; v_limit integer:=25; v_plan text:='free'; v_match_id uuid; v_conversation_id uuid;
  v_user_a uuid; v_user_b uuid; v_period_start timestamptz; v_super_limit integer:=0; v_super_used integer:=0; v_credit_balance integer:=0; v_existing public.interaction_action;
begin
  if v_from is null then raise exception 'not_authenticated'; end if;
  if p_to_user is null or p_to_user=v_from then raise exception 'invalid_target'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_from::text,0));
  if not exists(select 1 from public.profiles p where p.id=v_from and p.status='active') then raise exception 'profile_not_active'; end if;
  if not exists(select 1 from public.profiles p where p.id=p_to_user and p.status='active') then raise exception 'target_unavailable'; end if;
  if exists(select 1 from public.blocks b where (b.blocker_id=v_from and b.blocked_id=p_to_user) or (b.blocker_id=p_to_user and b.blocked_id=v_from)) then raise exception 'blocked_pair'; end if;

  select s.product_id,s.current_period_start,coalesce((cp.entitlements->>'superfuegos_per_period')::integer,0)
  into v_plan,v_period_start,v_super_limit
  from public.subscriptions s join public.catalog_products cp on cp.id=s.product_id
  where s.user_id=v_from and s.status in ('trialing','active') and (s.current_period_end is null or s.current_period_end>now())
  order by s.created_at desc limit 1;
  if v_plan in ('fuego_plus','fuego_gold') then v_limit:=9999; end if;

  if p_action in ('like','superfuego') then
    select count(*) into v_today_count from public.interactions i where i.from_user_id=v_from and i.action in ('like','superfuego') and i.created_at>=date_trunc('day',now());
    if v_today_count>=v_limit then raise exception 'daily_like_limit_reached'; end if;
  end if;

  select action into v_existing from public.interactions where from_user_id=v_from and to_user_id=p_to_user;
  if p_action='superfuego' and v_existing is distinct from 'superfuego' then
    if public.site_free_access_enabled() then
      select count(*) into v_super_used from public.interactions i
      where i.from_user_id=v_from and i.action='superfuego' and i.updated_at>=date_trunc('day',now());
      if v_super_used>=5 then raise exception 'superfuego_limit_reached'; end if;
    elsif v_plan='fuego_gold' and v_super_limit>0 then
      select count(*) into v_super_used from public.interactions i where i.from_user_id=v_from and i.action='superfuego' and i.updated_at>=coalesce(v_period_start,date_trunc('month',now()));
      if v_super_used>=v_super_limit then raise exception 'superfuego_limit_reached'; end if;
    else
      select coalesce(sum(delta),0)::integer into v_credit_balance from public.entitlement_ledger e where e.user_id=v_from and e.entitlement='superfuego_credits' and (e.expires_at is null or e.expires_at>now());
      if v_credit_balance<1 then raise exception 'superfuego_required'; end if;
      insert into public.entitlement_ledger(user_id,entitlement,delta,source_type,source_id) values(v_from,'superfuego_credits',-1,'interaction',p_to_user::text);
    end if;
  end if;

  insert into public.interactions(from_user_id,to_user_id,action) values(v_from,p_to_user,p_action)
  on conflict(from_user_id,to_user_id) do update set action=excluded.action,updated_at=now();

  if p_action in ('like','superfuego') and exists(select 1 from public.interactions i where i.from_user_id=p_to_user and i.to_user_id=v_from and i.action in ('like','superfuego')) then
    if v_from::text<p_to_user::text then v_user_a:=v_from;v_user_b:=p_to_user;else v_user_a:=p_to_user;v_user_b:=v_from;end if;
    insert into public.matches(user_a,user_b,status) values(v_user_a,v_user_b,'active')
    on conflict(user_a,user_b) do update set status='active',ended_at=null returning id into v_match_id;
    insert into public.conversations(match_id) values(v_match_id)
    on conflict(match_id) do update set match_id=excluded.match_id returning id into v_conversation_id;
    insert into public.conversation_members(conversation_id,user_id) values(v_conversation_id,v_user_a),(v_conversation_id,v_user_b) on conflict do nothing;
    return jsonb_build_object('matched',true,'match_id',v_match_id,'conversation_id',v_conversation_id);
  end if;
  return jsonb_build_object('matched',false);
end; $function$;

CREATE OR REPLACE FUNCTION public.admin_save_ad_creative(p_slot text, p_title text, p_body text, p_cta text, p_link text, p_image text, p_video text, p_active boolean, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.admin_has_any_role(array['super_admin','growth','content','finance'])
    or not public.merchant_role_is_current(array['super_admin','growth','content','finance']) then raise exception 'forbidden'; end if;
  if p_slot is null or p_slot not in ('sitewide','home','shop','astro','gifts-hub','gifts-navidad','gifts-tool-amigo-secreto','gifts-tool-sorteador',
      'gifts-tool-adviento','gifts-tool-ruleta','gifts-tool-tarjetas','gifts-tool-cumpleanos')
    or length(p_title)>100 or length(p_body)>700 or length(p_cta)>45
    or (p_start is not null and p_end is not null and p_end<=p_start)
    or ((nullif(btrim(p_cta),'') is null) <> (p_link is null))
    or (p_active and coalesce(nullif(btrim(p_title),''),nullif(btrim(p_body),''),p_image,p_video,p_link) is null)
    or exists(select 1 from unnest(array[p_link,p_image,p_video]) u(value)
      where value is not null and (length(value)>1500 or value !~ '^https://[^/@[:space:]]+([/?#]|$)' or value ~ '[[:space:]]'))
    then raise exception 'invalid_creative';
  end if;
  insert into public.site_ads(slot_key,title,body,cta_text,cta_url,image_url,video_url,active,starts_at,ends_at,updated_by,updated_at)
  values(p_slot,p_title,p_body,p_cta,p_link,p_image,p_video,coalesce(p_active,false),p_start,p_end,auth.uid(),now())
  on conflict(slot_key) do update set title=excluded.title,body=excluded.body,cta_text=excluded.cta_text,cta_url=excluded.cta_url,
    image_url=excluded.image_url,video_url=excluded.video_url,active=excluded.active,starts_at=excluded.starts_at,
    ends_at=excluded.ends_at,updated_by=excluded.updated_by,updated_at=excluded.updated_at;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(auth.uid(),'site_ad_upsert','site_ad',p_slot,jsonb_build_object('title',p_title,'active',coalesce(p_active,false)));
end; $function$;

CREATE OR REPLACE FUNCTION public.gift_get_paid_theme(p_slug text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select p.settings->>'freeTheme' from public.gift_projects p
    where public.site_free_access_enabled() and p.share_slug=p_slug and p.status='active'
      and p.settings->>'freeTheme' in ('royal','crystal','night','ruby','gold')), (select case
    when p.settings->>'paidTheme' in ('royal','crystal','night','ruby','gold')
        and bool_or(e.product_id='GIFT_THEME_PREMIUM') then p.settings->>'paidTheme'
    when bool_or(e.product_id='GIFT_CALENDAR_GOLD') then 'gold'
    when bool_or(e.product_id='GIFT_THEME_PREMIUM') then 'royal'
    else null end
  from public.gift_projects p
  join public.gift_entitlements e on e.project_id=p.id and e.status='active'
  join public.gift_orders o on o.id=e.order_id and o.status='captured'
  where p.share_slug=p_slug and p.status='active'
    and e.product_id in ('GIFT_THEME_PREMIUM','GIFT_CALENDAR_GOLD')
  group by p.id,p.settings));
$function$;

create or replace function public.gift_set_free_theme(p_project uuid, p_token text, p_theme text)
returns boolean language plpgsql security definer set search_path=public,extensions as $$
begin
  if not public.site_free_access_enabled() or p_theme is null or p_theme not in ('royal','crystal','night','ruby','gold') then
    return false;
  end if;
  update public.gift_projects p
    set settings=jsonb_set(coalesce(p.settings,'{}'::jsonb),'{freeTheme}',to_jsonb(p_theme),true)
    where p.id=p_project and p.status='active' and p.creator_token_hash=public.gift_token_hash(p_token);
  return found;
end; $$;
revoke all on function public.gift_set_free_theme(uuid,text,text) from public;
grant execute on function public.gift_set_free_theme(uuid,text,text) to anon,authenticated;

create or replace function public.claim_free_profile_boost()
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  u uuid:=auth.uid();
  id uuid;
  eligibility jsonb;
begin
  if u is null then return jsonb_build_object('ok',false,'reason','not_authenticated'); end if;
  if not public.site_free_access_enabled() then return jsonb_build_object('ok',false,'reason','unavailable'); end if;
  perform pg_advisory_xact_lock(hashtextextended('free-boost:' || u::text,0));
  eligibility:=public.can_purchase_boost();
  if eligibility->>'eligible' <> 'true' then
    return jsonb_build_object('ok',false,'reason',eligibility->>'reason');
  end if;
  if exists(select 1 from public.boost_entitlements e
    where e.user_id=u and e.source_type='admin' and e.metadata->>'program'='site_free_access'
      and (e.created_at>now()-interval '30 days' or e.status in ('queued','active','paused'))) then
    return jsonb_build_object('ok',false,'reason','already_claimed');
  end if;
  id:=public.grant_boost_entitlement(u,'admin','site-free-'||gen_random_uuid()::text,'BOOST_7D',
    168,coalesce(public.commercial_config_number('paid_boost_weight',1.8),1.8),
    now()+interval '30 days',jsonb_build_object('program','site_free_access'));
  return jsonb_build_object('ok',true,'id',id);
end; $$;
revoke all on function public.claim_free_profile_boost() from public,anon;
grant execute on function public.claim_free_profile_boost() to authenticated;
