-- Sale editions reuse existing entitlement primary keys. Only authorized owners see edition IDs.
create or replace function public.gift_get_paid_editions(p_project uuid, p_token text)
returns jsonb language sql stable security definer set search_path=public,extensions as $$
  select coalesce(jsonb_agg(jsonb_build_object('sku',e.product_id,'id',e.id) order by e.created_at desc),'[]'::jsonb)
  from public.gift_entitlements e
  join public.gift_orders o on o.id=e.order_id and o.status='captured'
  join public.gift_projects p on p.id=e.project_id and p.status='active'
  where p.id=p_project and p.creator_token_hash=public.gift_token_hash(p_token)
    and e.status='active';
$$;
revoke all on function public.gift_get_paid_editions(uuid,text) from public;
grant execute on function public.gift_get_paid_editions(uuid,text) to anon,authenticated,service_role;

-- Public presentation returns an approved palette, without exposing purchase identifiers.
create or replace function public.gift_get_paid_theme(p_slug text)
returns text language sql stable security definer set search_path=public as $$
  select case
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
  group by p.id,p.settings;
$$;
revoke all on function public.gift_get_paid_theme(text) from public;
grant execute on function public.gift_get_paid_theme(text) to anon,authenticated,service_role;

create or replace function public.gift_set_paid_theme(p_project uuid, p_token text, p_theme text)
returns boolean language plpgsql security definer set search_path=public,extensions as $$
begin
  if p_theme is null or p_theme not in ('royal','crystal','night','ruby','gold') then return false; end if;
  update public.gift_projects p
    set settings=jsonb_set(coalesce(p.settings,'{}'::jsonb),'{paidTheme}',to_jsonb(p_theme),true)
    where p.id=p_project and p.status='active' and p.creator_token_hash=public.gift_token_hash(p_token)
      and exists(
        select 1 from public.gift_entitlements e
        join public.gift_orders o on o.id=e.order_id and o.status='captured'
        where e.project_id=p.id and e.status='active' and e.product_id='GIFT_THEME_PREMIUM'
      );
  return found;
end; $$;
revoke all on function public.gift_set_paid_theme(uuid,text,text) from public;
grant execute on function public.gift_set_paid_theme(uuid,text,text) to anon,authenticated,service_role;

-- Reuse one open attempt per project and product, including retries on a different device.
create or replace function public.create_gift_order_anon(
  p_sku text, p_idempotency_key text, p_project_id uuid, p_creator_token text, p_session text
)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  sku public.gift_products%rowtype;
  ord public.gift_orders%rowtype;
  prj public.gift_projects%rowtype;
  v_key text := trim(coalesce(p_idempotency_key,''));
  v_hash text;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_sku not in ('GIFT_THEME_PREMIUM','GIFT_CALENDAR_GOLD','GIFT_MEMORY_BOOK_HD') then raise exception 'product_unavailable'; end if;
  if v_key !~ '^[A-Za-z0-9._:-]{8,200}$' then raise exception 'invalid_idempotency_key'; end if;
  select * into prj from public.gift_projects where id=p_project_id and status='active';
  if not found or prj.creator_token_hash is distinct from public.gift_token_hash(p_creator_token) then
    raise exception 'invalid_creator_token';
  end if;
  select * into sku from public.gift_products where id=p_sku and active and price_minor_pen>0;
  if not found then raise exception 'product_unavailable'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_project_id::text || ':' || p_sku, 0));
  v_hash := public.gift_session_global('gift:'||p_project_id::text||':'||coalesce(p_session,'anon'));
  select * into ord from public.gift_orders
    where project_id=p_project_id and provider='yape' and product_id=p_sku
      and (status in ('captured','created') or (buyer_session_hash=v_hash and idempotency_key=v_key))
    order by case status when 'captured' then 0 when 'created' then 1 else 2 end, created_at desc limit 1;
  if found then
    return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'providerOrderId',ord.provider_order_id,
      'amountMinor',ord.amount_minor,'currency',ord.currency);
  end if;
  insert into public.gift_orders(project_id,product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
  values (p_project_id,p_sku,v_hash,'yape',sku.price_minor_pen,'PEN','created',v_key)
  returning * into ord;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency);
end;
$$;
revoke all on function public.create_gift_order_anon(text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.create_gift_order_anon(text,text,uuid,text,text) to service_role;
