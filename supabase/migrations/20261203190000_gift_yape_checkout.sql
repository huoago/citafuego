-- CitaFuego V3.0 P1 — Gifts PEN checkout via Mercado Pago Yape (live).
-- Independent of the Boost path: separate SKUs, order flow and entitlements.
-- SKUs remain inactive until a real delivery test is accepted.

-- Ensure the four V3 SKUs with exact PEN prices (test prices, adjustable)
insert into public.gift_products(id,label,price_minor_usd,price_minor_pen,kind,active) values
('GIFT_THEME_PREMIUM','{"es":"Tema premium de Navidad","en":"Premium Christmas theme"}',399,399,'theme',false),
('GIFT_CALENDAR_GOLD','{"es":"Calendario dorado de Navidad","en":"Golden Christmas calendar"}',699,699,'gold_calendar',false),
('GIFT_SECRET_SANTA_PREMIUM','{"es":"Tema premium de intercambio","en":"Premium gift exchange theme"}',699,699,'theme',false),
('GIFT_MEMORY_BOOK_HD','{"es":"Álbum conmemorativo HD","en":"HD keepsake album"}',999,999,'keepsake_hd',false)
on conflict(id) do update set label=excluded.label, price_minor_pen=excluded.price_minor_pen, price_minor_usd=excluded.price_minor_usd, kind=excluded.kind;

-- Create a gift order (server-side price validation; PEN only)
create or replace function public.create_gift_order(p_sku text, p_idempotency_key text, p_project_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  buyer uuid:=auth.uid();
  sku public.gift_products%rowtype;
  ord public.gift_orders%rowtype;
  v_key text:=trim(coalesce(p_idempotency_key,''));
begin
  if buyer is null then raise exception 'not_authenticated'; end if;
  if p_sku !~ '^[A-Z0-9_]{3,64}$' then raise exception 'invalid_sku'; end if;
  if v_key !~ '^[A-Za-z0-9._:-]{8,200}$' then raise exception 'invalid_idempotency_key'; end if;
  select * into sku from public.gift_products where id=p_sku and active;
  if not found then raise exception 'product_unavailable'; end if;
  -- PEN only in this phase (USD/PayPal disabled)
  if sku.price_minor_pen is null or sku.price_minor_pen <= 0 then raise exception 'pen_price_missing'; end if;

  select * into ord from public.gift_orders where buyer_session_hash is null and buyer_user_id=buyer and idempotency_key=v_key;
  if found then
    return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency,'alreadyExists',true);
  end if;

  insert into public.gift_orders(project_id,product_id,buyer_user_id,provider,amount_minor,currency,status,idempotency_key)
  values(p_project_id,p_sku,buyer,'yape',sku.price_minor_pen,'PEN','created',v_key)
  returning * into ord;

  return jsonb_build_object('ok',true,'orderId',ord.id,'status','created','amountMinor',ord.amount_minor,'currency','PEN','alreadyExists',false);
end; $$;
revoke all on function public.create_gift_order(text,text,uuid) from public,anon;
grant execute on function public.create_gift_order(text,text,uuid) to authenticated,service_role;

-- Anonymous order: buyer proves ownership of the gift project via creator token
create or replace function public.create_gift_order_anon(p_sku text, p_idempotency_key text, p_project_id uuid, p_creator_token text, p_session text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  sku public.gift_products%rowtype;
  ord public.gift_orders%rowtype;
  prj public.gift_projects%rowtype;
  v_key text:=trim(coalesce(p_idempotency_key,''));
  v_hash text;
begin
  if p_sku !~ '^[A-Z0-9_]{3,64}$' then raise exception 'invalid_sku'; end if;
  if v_key !~ '^[A-Za-z0-9._:-]{8,200}$' then raise exception 'invalid_idempotency_key'; end if;
  select * into prj from public.gift_projects where id=p_project_id;
  if not found then raise exception 'project_not_found'; end if;
  if public.gift_token_hash(p_creator_token)<>prj.creator_token_hash then raise exception 'invalid_creator_token'; end if;
  select * into sku from public.gift_products where id=p_sku and active;
  if not found then raise exception 'product_unavailable'; end if;
  if sku.price_minor_pen is null or sku.price_minor_pen <= 0 then raise exception 'pen_price_missing'; end if;
  v_hash:=public.gift_session_global(coalesce(p_session,'anon'));
  select * into ord from public.gift_orders where buyer_session_hash=v_hash and idempotency_key=v_key;
  if found then
    return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency,'alreadyExists',true);
  end if;
  insert into public.gift_orders(project_id,product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
  values(p_project_id,p_sku,v_hash,'yape',sku.price_minor_pen,'PEN','created',v_key)
  returning * into ord;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status','created','amountMinor',ord.amount_minor,'currency','PEN','alreadyExists',false);
end; $$;
revoke all on function public.create_gift_order_anon(text,text,uuid,text,text) from public,anon;
grant execute on function public.create_gift_order_anon(text,text,uuid,text,text) to public,anon,authenticated;

-- Grant a gift entitlement (idempotent) on capture
create or replace function public.grant_gift_entitlement(p_order_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  ord public.gift_orders%rowtype;
  v_id uuid;
begin
  select * into ord from public.gift_orders where id=p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if ord.project_id is null then raise exception 'project_required'; end if;
  insert into public.gift_entitlements(order_id,project_id,product_id,status)
  values(ord.id,ord.project_id,ord.product_id,'active')
  on conflict(order_id) do update set status='active'
  returning id into v_id;
  return v_id;
end; $$;
revoke all on function public.grant_gift_entitlement(uuid) from public,anon,authenticated;
grant execute on function public.grant_gift_entitlement(uuid) to service_role;

-- Reconcile a gift Yape payment (service role)
create or replace function public.reconcile_gift_yape_payment(p_order uuid, p_payment_id text, p_status text, p_amount integer, p_refunded integer)
returns text language plpgsql security definer set search_path=public as $$
declare
  ord public.gift_orders%rowtype;
  sku public.gift_products%rowtype;
  reversal_kind text; next_status text;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_payment_id is null or p_payment_id !~ '^[0-9]{1,24}$' then raise exception 'provider_payment_mismatch'; end if;
  select * into ord from public.gift_orders where id=p_order and provider='yape' for update;
  if not found then return 'not_found'; end if;
  select * into sku from public.gift_products where id=ord.product_id;
  if not found or sku.price_minor_pen is distinct from ord.amount_minor or ord.currency<>'PEN' then raise exception 'order_terms_mismatch'; end if;
  if p_amount is distinct from ord.amount_minor then raise exception 'amount_mismatch'; end if;
  if (ord.provider_order_id is not null and ord.provider_order_id <> p_payment_id) then raise exception 'provider_order_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;

  if p_status in ('refunded','charged_back') or p_refunded >= p_amount then
    reversal_kind := case when p_status='charged_back' then 'chargeback' else 'refund' end;
    next_status := case when reversal_kind='chargeback' then 'disputed' else 'refunded' end;
    update public.gift_entitlements set status='revoked' where order_id=p_order and status='active';
    update public.gift_orders set status=next_status, provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return next_status;
  end if;

  if p_status='approved' then
    if ord.status='captured' then return 'captured'; end if;
    update public.gift_orders set status='captured', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    perform public.grant_gift_entitlement(p_order);
    return 'captured';
  end if;

  if ord.status in ('captured','failed') then return ord.status; end if;
  if p_status in ('rejected','cancelled') then
    update public.gift_orders set status='failed', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return 'failed';
  end if;
  update public.gift_orders set status='created', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
  return 'processing';
end; $$;
revoke all on function public.reconcile_gift_yape_payment(uuid,text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.reconcile_gift_yape_payment(uuid,text,text,integer,integer) to service_role;
