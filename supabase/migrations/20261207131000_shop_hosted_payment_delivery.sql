create function public.create_shop_hosted_order(p_skus jsonb, p_idempotency_key text, p_session text, p_provider text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  requested text[];
  v_currency text;

  purchased text[];
  v_hash text;
  lines jsonb;
  v_total integer;
  ord public.gift_orders%rowtype;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_provider is null or p_provider not in ('mercadopago','paypal') then raise exception 'unsupported_provider'; end if;
  v_currency:=case when p_provider='paypal' then 'USD' else 'PEN' end;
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
    if ord.product_id<>'SHOP_CART' or ord.provider<>p_provider or ord.currency<>v_currency or purchased is distinct from requested then raise exception 'request_changed'; end if;
  else
    -- One snapshot supplies the order total and every charged line.
    with priced as (
      select g.id as sku,case v_currency when 'USD' then g.price_minor_usd else public.digital_effective_price(g) end as amount_minor
      from public.gift_products g where g.id=any(requested) and g.active and g.kind in ('doc','download')
    )
    select jsonb_agg(to_jsonb(p)),sum(p.amount_minor) into lines,v_total from priced p where p.amount_minor>0;
    if coalesce(jsonb_array_length(lines),0)<>cardinality(requested) then raise exception 'product_unavailable'; end if;
    insert into public.gift_orders(product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
    values('SHOP_CART',v_hash,p_provider,v_total,v_currency,'created',p_idempotency_key) returning * into ord;
    insert into public.shop_order_items(order_id,sku,amount_minor)
    select ord.id,p.sku,p.amount_minor from jsonb_to_recordset(lines) p(sku text,amount_minor integer);
  end if;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency);
end; $$;
revoke all on function public.create_shop_hosted_order(jsonb,text,text,text) from public,anon,authenticated;
grant execute on function public.create_shop_hosted_order(jsonb,text,text,text) to service_role;

create or replace function public.shop_get_order_status(p_order uuid,p_session text)
returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
declare payment public.gift_orders%rowtype;
begin
  if coalesce(p_session,'') !~ '^[0-9a-fA-F-]{36}$' then return null; end if;
  select * into payment from public.gift_orders where id=p_order and product_id='SHOP_CART'
    and provider in ('yape','mercadopago','paypal') and project_id is null and buyer_session_hash=public.gift_session_global('shop:'||p_session);
  if not found then return null; end if;
  return jsonb_build_object('status',payment.status,'amountMinor',payment.amount_minor,'currency',payment.currency,'provider',payment.provider,
    'items',coalesce((select jsonb_agg(i.sku order by i.sku) from public.shop_order_items i where i.order_id=p_order),'[]'::jsonb),
    'entitlements',coalesce((select jsonb_agg(e.sku order by e.sku) from public.shop_entitlements e
      where e.order_id=p_order and e.status='active' and payment.status='captured'),'[]'::jsonb));
end; $$;
revoke all on function public.shop_get_order_status(uuid,text) from public,anon,authenticated;
grant execute on function public.shop_get_order_status(uuid,text) to service_role;

-- Purchase history uses the same browser ownership proof as checkout and delivery.
create or replace function public.shop_list_orders(p_session text)
returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if coalesce(p_session,'') !~ '^[0-9a-fA-F-]{36}$' then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('orderId',o.id,'status',o.status,'amountMinor',o.amount_minor,
      'currency',o.currency,'createdAt',o.created_at,'items',case when o.product_id='SHOP_CART' then
      coalesce((select jsonb_agg(i.sku order by i.sku) from public.shop_order_items i where i.order_id=o.id),'[]'::jsonb)
      else jsonb_build_array(o.product_id) end) order by o.created_at desc,o.id)
    from (
      select id,status,amount_minor,created_at,product_id,currency from public.gift_orders
      where buyer_session_hash=public.gift_session_global('shop:'||p_session)
        and project_id is null and (provider='yape' or (product_id='SHOP_CART' and provider in ('mercadopago','paypal')))
      order by created_at desc,id limit 100
    ) o
  ),'[]'::jsonb);
end; $$;
revoke all on function public.shop_list_orders(text) from public,anon,authenticated;
grant execute on function public.shop_list_orders(text) to service_role;

-- Keep hosted attempts out of the buyer API. The application uses a service credential for this exchange.
create table public.shop_hosted_sessions (
  order_id uuid primary key references public.gift_orders(id) on delete cascade,
  checkout_url text,
  preference_id text,
  created_at timestamptz not null default now()
);
alter table public.shop_hosted_sessions enable row level security;
revoke all on table public.shop_hosted_sessions from public,anon,authenticated;
grant select,insert,update,delete on table public.shop_hosted_sessions to service_role;

create unique index shop_hosted_unique_capture
  on public.gift_orders(provider,provider_capture_id)
  where product_id='SHOP_CART' and provider in ('mercadopago','paypal') and provider_capture_id is not null;

-- Inputs come from a provider-authenticated lookup or verified event, never the browser return.
create function public.record_shop_hosted_capture(p_order uuid,p_provider text,p_capture_id text,p_state text,p_amount integer,p_currency text)
returns text language plpgsql security definer set search_path=public,extensions as $$
declare ord public.gift_orders%rowtype; total integer;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_provider is null or p_provider not in ('mercadopago','paypal')
    or p_state is null or p_state not in ('captured','refunded','disputed')
    or coalesce(p_capture_id,'') !~ '^[A-Za-z0-9-]{1,64}$' then raise exception 'invalid_capture'; end if;
  select * into ord from public.gift_orders where id=p_order and product_id='SHOP_CART'
    and provider=p_provider and project_id is null for update;
  if not found then return 'not_found'; end if;
  select sum(amount_minor) into total from public.shop_order_items where order_id=p_order;
  if total is distinct from ord.amount_minor or p_amount is distinct from ord.amount_minor
    or p_currency is distinct from ord.currency then raise exception 'payment_terms_mismatch'; end if;
  if ord.provider_capture_id is not null and ord.provider_capture_id<>p_capture_id then raise exception 'capture_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;
  if p_state='captured' then
    insert into public.shop_entitlements(order_id,sku)
      select p_order,sku from public.shop_order_items where order_id=p_order
      on conflict(order_id,sku) do nothing;
  else
    update public.shop_entitlements set status='revoked' where order_id=p_order and status='active';
  end if;
  update public.gift_orders set status=p_state,provider_capture_id=p_capture_id,updated_at=now() where id=p_order;
  return p_state;
end; $$;
revoke all on function public.record_shop_hosted_capture(uuid,text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.record_shop_hosted_capture(uuid,text,text,text,integer,text) to service_role;

create function public.get_shop_paypal_quote(p_skus text[])
returns jsonb language sql stable security definer set search_path=public as $$
  select case when cardinality(p_skus) between 1 and 50 and count(*)=cardinality(p_skus)
    then to_jsonb(sum(price_minor_usd)) end
  from public.gift_products where id=any(p_skus) and active and kind in ('doc','download') and price_minor_usd>0;
$$;
revoke all on function public.get_shop_paypal_quote(text[]) from public,anon,authenticated;
grant execute on function public.get_shop_paypal_quote(text[]) to service_role;
