-- CitaFuego Gifts — admin holiday management RPCs (trust_admin only).
create or replace function public.gift_admin_list_holidays(p_status text default null, p_limit int default 200)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('holidays',(select coalesce(jsonb_agg(to_jsonb(h) order by h.date_on desc),'[]'::jsonb)
    from public.holiday_events h
    where (p_status is null or h.status=p_status)
    order by h.date_on desc
    limit greatest(least(coalesce(p_limit,200),500),1)));
end; $$;
revoke all on function public.gift_admin_list_holidays(text,int) from public,anon;
grant execute on function public.gift_admin_list_holidays(text,int) to authenticated,service_role;

create or replace function public.gift_admin_upsert_holiday(
  p_slug text, p_name jsonb, p_country text, p_date_on date,
  p_region text default null, p_date_type text default 'fixed', p_timezone text default 'America/Lima',
  p_category text default 'cultural', p_source text default null, p_cultural_note jsonb default '{}'::jsonb,
  p_template_hints text[] default '{}', p_seo_keywords jsonb default '[]'::jsonb, p_status text default 'draft'
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_slug !~ '^[a-z0-9-]{4,80}$' then raise exception 'invalid_slug'; end if;
  if p_date_type not in ('fixed','floating') then raise exception 'invalid_date_type'; end if;
  if p_category not in ('legal','cultural','commercial') then raise exception 'invalid_category'; end if;
  if p_status not in ('draft','published','archived') then raise exception 'invalid_status'; end if;
  insert into public.holiday_events(slug,name,country,region,date_on,date_type,timezone,category,source,verified_at,cultural_note,template_hints,seo_keywords,status)
  values(p_slug,p_name,p_country,p_region,p_date_on,p_date_type,p_timezone,p_category,p_source,now(),coalesce(p_cultural_note,'{}'::jsonb),p_template_hints,coalesce(p_seo_keywords,'[]'::jsonb),p_status)
  on conflict(slug) do update set
    name=excluded.name,country=excluded.country,region=excluded.region,date_on=excluded.date_on,date_type=excluded.date_type,
    timezone=excluded.timezone,category=excluded.category,source=excluded.source,verified_at=now(),
    cultural_note=excluded.cultural_note,template_hints=excluded.template_hints,seo_keywords=excluded.seo_keywords,status=excluded.status;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'holiday_upsert','holiday_event',p_slug,jsonb_build_object('status',p_status,'dateOn',p_date_on));
  return jsonb_build_object('ok',true,'slug',p_slug);
end; $$;
revoke all on function public.gift_admin_upsert_holiday(text,jsonb,text,date,text,text,text,text,text,jsonb,text[],jsonb,text) from public,anon;
grant execute on function public.gift_admin_upsert_holiday(text,jsonb,text,date,text,text,text,text,text,jsonb,text[],jsonb,text) to authenticated,service_role;
