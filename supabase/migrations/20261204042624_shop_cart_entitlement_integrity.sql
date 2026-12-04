-- One fulfillment per paid line. Retain existing orders and entitlements.
alter table public.shop_entitlements drop constraint if exists shop_entitlements_order_id_key;
create unique index if not exists shop_entitlements_order_sku_uidx on public.shop_entitlements(order_id,sku);
revoke all on public.shop_order_items, public.shop_entitlements from public, anon, authenticated;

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
    select jsonb_agg(jsonb_build_object('sku',g.id,'amount_minor',g.price_minor_pen)),sum(g.price_minor_pen)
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

create or replace function public.shop_get_order_status(p_order uuid,p_session text)
returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
declare payment public.gift_orders%rowtype;
begin
  if coalesce(p_session,'') !~ '^[0-9a-fA-F-]{36}$' then return null; end if;
  select * into payment from public.gift_orders where id=p_order and product_id='SHOP_CART'
    and provider='yape' and buyer_session_hash=public.gift_session_global('shop:'||p_session);
  if not found then return null; end if;
  return jsonb_build_object('status',payment.status,'amountMinor',payment.amount_minor,'currency',payment.currency,
    'items',coalesce((select jsonb_agg(i.sku order by i.sku) from public.shop_order_items i where i.order_id=p_order),'[]'::jsonb),
    'entitlements',coalesce((select jsonb_agg(e.sku order by e.sku) from public.shop_entitlements e
      where e.order_id=p_order and e.status='active' and payment.status='captured'),'[]'::jsonb));
end; $$;
revoke all on function public.shop_get_order_status(uuid,text) from public,anon,authenticated;
grant execute on function public.shop_get_order_status(uuid,text) to service_role;

create or replace function public.reconcile_shop_yape_payment(p_order uuid,p_payment_id text,p_status text,p_amount integer,p_refunded integer)
returns text language plpgsql security definer set search_path=public,extensions as $$
declare ord public.gift_orders%rowtype; total integer; next_status text;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if coalesce(p_payment_id,'') !~ '^[0-9]{1,24}$' then raise exception 'provider_payment_mismatch'; end if;
  select * into ord from public.gift_orders where id=p_order and provider='yape' and project_id is null for update;
  if not found then return 'not_found'; end if;
  if ord.currency is distinct from 'PEN' then raise exception 'order_terms_mismatch'; end if;
  if ord.product_id='SHOP_CART' then
    select sum(amount_minor) into total from public.shop_order_items where order_id=p_order;
    if total is distinct from ord.amount_minor then raise exception 'order_terms_mismatch'; end if;
  end if;
  if p_amount is distinct from ord.amount_minor or p_amount<=0 then raise exception 'amount_mismatch'; end if;
  if ord.provider_order_id is not null and ord.provider_order_id<>p_payment_id then raise exception 'provider_order_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;
  if p_status in ('refunded','charged_back') or p_refunded>=p_amount then
    next_status := case when p_status='charged_back' then 'disputed' else 'refunded' end;
    update public.shop_entitlements set status='revoked' where order_id=p_order and status='active';
  elsif p_status='approved' then
    next_status := 'captured';
    if ord.product_id='SHOP_CART' then
      insert into public.shop_entitlements(order_id,sku)
      select p_order,sku from public.shop_order_items where order_id=p_order
      on conflict(order_id,sku) do update set status='active';
    else
      insert into public.shop_entitlements(order_id,sku) values(p_order,ord.product_id)
      on conflict(order_id,sku) do update set status='active';
    end if;
  elsif ord.status in ('captured','failed') then
    return ord.status;
  elsif p_status in ('rejected','cancelled') then
    next_status := 'failed';
  else
    next_status := 'created';
  end if;
  update public.gift_orders set status=next_status,provider_order_id=p_payment_id,updated_at=now() where id=p_order;
  return case when next_status='created' then 'processing' else next_status end;
end; $$;
revoke all on function public.reconcile_shop_yape_payment(uuid,text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.reconcile_shop_yape_payment(uuid,text,text,integer,integer) to service_role;
