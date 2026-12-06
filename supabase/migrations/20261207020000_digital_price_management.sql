create function public.merchant_role_is_current(p_roles text[])
returns boolean language sql stable set search_path=public as $$
  select exists(
    select 1 from public.admin_user_roles r
    where r.user_id=auth.uid() and r.role_id=any(p_roles)
      and (r.expires_at is null or r.expires_at>statement_timestamp())
  );
$$;
revoke all on function public.merchant_role_is_current(text[]) from public,anon,authenticated;

alter table public.gift_products
  add column offer_minor_pen integer,
  add column offer_starts_at timestamptz,
  add column offer_ends_at timestamptz,
  add constraint gift_products_valid_offer check (
    (offer_minor_pen is null and offer_starts_at is null and offer_ends_at is null)
    or (offer_minor_pen between 500 and price_minor_pen-1
      and (offer_ends_at is null or offer_starts_at is null or offer_ends_at>offer_starts_at))
  );

create function public.digital_effective_price(p_product public.gift_products)
returns integer language sql stable set search_path=public as $$
  select case when (p_product).offer_minor_pen is not null
    and ((p_product).offer_starts_at is null or (p_product).offer_starts_at<=statement_timestamp())
    and ((p_product).offer_ends_at is null or (p_product).offer_ends_at>statement_timestamp())
    then (p_product).offer_minor_pen else (p_product).price_minor_pen end;
$$;
revoke all on function public.digital_effective_price(public.gift_products) from public,anon,authenticated;

create function public.get_digital_prices(p_skus text[])
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(p.id,jsonb_build_object('baseMinor',p.price_minor_pen,
    'amountMinor',public.digital_effective_price(p),'active',p.active)),'{}'::jsonb)
  from public.gift_products p
  where cardinality(p_skus)<=100 and p.id=any(p_skus) and p.price_minor_pen>0;
$$;
revoke all on function public.get_digital_prices(text[]) from public;
grant execute on function public.get_digital_prices(text[]) to anon,authenticated,service_role;

create function public.admin_list_digital_prices()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.admin_has_any_role(array['super_admin','finance','analyst'])
    or not public.merchant_role_is_current(array['super_admin','finance','analyst']) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('sku',p.id,'name',coalesce(p.label->>'es',p.id),
    'baseMinor',p.price_minor_pen,'amountMinor',public.digital_effective_price(p),'offerMinor',p.offer_minor_pen,
    'startsAt',p.offer_starts_at,'endsAt',p.offer_ends_at,'active',p.active) order by p.active desc,p.label->>'es',p.id),'[]'::jsonb)
    from public.gift_products p where p.id<>'SHOP_CART' and (p.price_minor_pen>0 or p.active or p.id like 'STUDIO_%'));
end; $$;
revoke all on function public.admin_list_digital_prices() from public,anon;
grant execute on function public.admin_list_digital_prices() to authenticated;

create function public.admin_set_digital_price(p_sku text,p_base integer,p_offer integer,p_start timestamptz,p_end timestamptz)
returns void language plpgsql security definer set search_path=public as $$
declare previous public.gift_products%rowtype;
begin
  if not public.admin_has_any_role(array['super_admin','finance'])
    or not public.merchant_role_is_current(array['super_admin','finance']) then raise exception 'forbidden'; end if;
  if p_base is null or p_base not between 500 and 9999999
    or (p_offer is not null and (p_offer<500 or p_offer>=p_base))
    or (p_offer is null and (p_start is not null or p_end is not null))
    or (p_start is not null and p_end is not null and p_end<=p_start)
    then raise exception 'invalid_price'; end if;
  select * into previous from public.gift_products where id=p_sku and id<>'SHOP_CART' for update;
  if not found then raise exception 'product_not_found'; end if;
  update public.gift_products set price_minor_pen=p_base,offer_minor_pen=p_offer,offer_starts_at=p_start,offer_ends_at=p_end where id=p_sku;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,before_summary,after_summary)
  values(auth.uid(),'digital_price_update','gift_product',p_sku,
    jsonb_build_object('priceMinor',previous.price_minor_pen,'offerMinor',previous.offer_minor_pen,
      'startsAt',previous.offer_starts_at,'endsAt',previous.offer_ends_at),
    jsonb_build_object('priceMinor',p_base,'offerMinor',p_offer,'startsAt',p_start,'endsAt',p_end));
end; $$;
revoke all on function public.admin_set_digital_price(text,integer,integer,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_set_digital_price(text,integer,integer,timestamptz,timestamptz) to authenticated;

-- Quote each line at purchase time and preserve the amounts already recorded on older orders.
create or replace function public.create_shop_cart_order(p_skus jsonb, p_idempotency_key text, p_session text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  requested text[];
  purchased text[];
  v_hash text;
  lines jsonb;
  v_total integer;
  ord public.gift_orders%rowtype;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if coalesce(p_session,'') !~ '^[0-9a-fA-F-]{36}$'
      or coalesce(p_idempotency_key,'') !~ '^[0-9a-fA-F-]{36}$' then raise exception 'invalid_session'; end if;
  if jsonb_typeof(p_skus) is distinct from 'array' then raise exception 'invalid_items'; end if;
  if jsonb_array_length(p_skus) not between 1 and 50 then raise exception 'invalid_items'; end if;
  select array_agg(s order by s) into requested from jsonb_array_elements_text(p_skus) a(s);
  if exists(select 1 from unnest(requested) a(s) where s is null or s !~ '^[A-Z0-9_]{3,64}$')
    or (select count(distinct s) from unnest(requested) a(s)) <> cardinality(requested) then raise exception 'invalid_items'; end if;
  v_hash := public.gift_session_global('shop:'||p_session);
  perform pg_advisory_xact_lock(hashtextextended(v_hash||p_idempotency_key,0));
  select * into ord from public.gift_orders o where buyer_session_hash=v_hash and idempotency_key=p_idempotency_key;
  if found then
    select array_agg(i.sku order by i.sku) into purchased from public.shop_order_items i where i.order_id=ord.id;
    if ord.product_id<>'SHOP_CART' or purchased is distinct from requested then raise exception 'request_changed'; end if;
  else
    -- One snapshot supplies the order total and every charged line.
    select jsonb_agg(jsonb_build_object('sku',g.id,'amount_minor',public.digital_effective_price(g))),sum(public.digital_effective_price(g))
    into lines,v_total from public.gift_products g where g.id=any(requested) and g.active
      and g.kind in ('doc','download') and g.price_minor_pen>0;
    if coalesce(jsonb_array_length(lines),0)<>cardinality(requested) then raise exception 'product_unavailable'; end if;
    insert into public.gift_orders(product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
    values('SHOP_CART',v_hash,'yape',v_total,'PEN','created',p_idempotency_key) returning * into ord;
    insert into public.shop_order_items(order_id,sku,amount_minor)
    select ord.id,p.sku,p.amount_minor from jsonb_to_recordset(lines) p(sku text,amount_minor integer);
  end if;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency);
end; $$;
revoke all on function public.create_shop_cart_order(jsonb,text,text) from public,anon,authenticated;
grant execute on function public.create_shop_cart_order(jsonb,text,text) to service_role;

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
  values (p_project_id,p_sku,v_hash,'yape',public.digital_effective_price(sku),'PEN','created',v_key)
  returning * into ord;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency);
end;
$$;
revoke all on function public.create_gift_order_anon(text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.create_gift_order_anon(text,text,uuid,text,text) to service_role;
