-- CitaFuego Gifts P1 — public holiday listing RPC (published rows only).
create or replace function public.gift_list_holidays(p_country text default null, p_limit int default 60)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return jsonb_build_object('holidays',(select coalesce(jsonb_agg(jsonb_build_object(
      'slug',h.slug,'name',h.name,'country',h.country,'dateOn',h.date_on,'dateType',h.date_type,
      'category',h.category,'timezone',h.timezone,'culturalNote',h.cultural_note
    ) order by h.date_on),'[]'::jsonb)
    from public.holiday_events h
    where h.status='published'
      and (p_country is null or h.country=p_country)
      and h.date_on>=current_date-1
    limit greatest(least(coalesce(p_limit,60),200),1)));
end; $$;
revoke all on function public.gift_list_holidays(text,int) from public;
grant execute on function public.gift_list_holidays(text,int) to public,anon,authenticated;
