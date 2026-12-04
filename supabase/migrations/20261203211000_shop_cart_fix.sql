-- Fix combined cart order: SHOP_CART placeholder + multi-item reconcile.
insert into public.gift_products(id,label,price_minor_pen,price_minor_usd,kind,active)
values('SHOP_CART','{"es":"Compra combinada del carrito"}',0,0,'download',true)
on conflict(id) do nothing;

create or replace function public.reconcile_shop_yape_payment(p_order uuid, p_payment_id text, p_status text, p_amount integer, p_refunded integer)
returns text language plpgsql security definer set search_path=public, extensions as $$
declare
  ord public.gift_orders%rowtype;
  total integer; reversal_kind text; next_status text; item record;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_payment_id is null or p_payment_id !~ '^[0-9]{1,24}$' then raise exception 'provider_payment_mismatch'; end if;
  select * into ord from public.gift_orders where id=p_order and provider='yape' for update;
  if not found then return 'not_found'; end if;
  if ord.product_id='SHOP_CART' then
    select coalesce(sum(amount_minor),0) into total from public.shop_order_items where order_id=p_order;
    if total is distinct from ord.amount_minor then raise exception 'order_terms_mismatch'; end if;
  else
    if not exists(select 1 from public.gift_products where id=ord.product_id and price_minor_pen is not distinct from ord.amount_minor) then raise exception 'order_terms_mismatch'; end if;
  end if;
  if ord.currency<>'PEN' then raise exception 'order_terms_mismatch'; end if;
  if p_amount is distinct from ord.amount_minor then raise exception 'amount_mismatch'; end if;
  if (ord.provider_order_id is not null and ord.provider_order_id <> p_payment_id) then raise exception 'provider_order_mismatch'; end if;
  if ord.status in ('refunded','disputed') then return ord.status; end if;

  if p_status in ('refunded','charged_back') or p_refunded >= p_amount then
    reversal_kind := case when p_status='charged_back' then 'chargeback' else 'refund' end;
    next_status := case when reversal_kind='chargeback' then 'disputed' else 'refunded' end;
    update public.shop_entitlements set status='revoked' where order_id=p_order and status='active';
    update public.gift_orders set status=next_status, provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    return next_status;
  end if;

  if p_status='approved' then
    if ord.status='captured' then return 'captured'; end if;
    update public.gift_orders set status='captured', provider_order_id=p_payment_id, updated_at=now() where id=p_order;
    if ord.product_id='SHOP_CART' then
      for item in select sku from public.shop_order_items where order_id=p_order loop
        insert into public.shop_entitlements(order_id,sku) values(p_order,item.sku)
          on conflict(order_id) do update set status='active';
      end loop;
    else
      insert into public.shop_entitlements(order_id,sku) values(p_order,ord.product_id)
        on conflict(order_id) do update set status='active';
    end if;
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
