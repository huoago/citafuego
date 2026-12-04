-- Combined cart checkout: one order with multiple shop items, one Yape payment.
-- Fixed fee charged once per transaction (not per item).
create table if not exists public.shop_order_items(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  sku text not null,
  amount_minor integer not null,
  unique(order_id, sku)
);
alter table public.shop_order_items enable row level security;

create or replace function public.create_shop_cart_order(p_skus jsonb, p_idempotency_key text, p_session text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  arr text[] := coalesce(public.jsonb_to_text_array(p_skus), array[]::text[]);
  v_key text := trim(coalesce(p_idempotency_key,''));
  v_hash text;
  ord public.gift_orders%rowtype;
  sku_id text; sku public.gift_products%rowtype; total integer := 0; cnt integer := 0;
begin
  if array_length(arr,1) is null or array_length(arr,1) < 1 or array_length(arr,1) > 50 then raise exception 'invalid_items'; end if;
  if v_key !~ '^[A-Za-z0-9._:-]{8,200}$' then raise exception 'invalid_idempotency_key'; end if;
  v_hash := public.gift_session_global(coalesce(p_session,'anon'));
  select * into ord from public.gift_orders where buyer_session_hash=v_hash and idempotency_key=v_key;
  if found then return jsonb_build_object('ok',true,'orderId',ord.id,'status',ord.status,'amountMinor',ord.amount_minor,'currency',ord.currency,'alreadyExists',true); end if;
  foreach sku_id in array arr loop
    select * into sku from public.gift_products where id=sku_id and active;
    if not found then raise exception 'product_unavailable'; end if;
    if sku.price_minor_pen is null or sku.price_minor_pen <= 0 then raise exception 'pen_price_missing'; end if;
    total := total + sku.price_minor_pen; cnt := cnt + 1;
  end loop;
  insert into public.gift_orders(product_id,buyer_session_hash,provider,amount_minor,currency,status,idempotency_key)
  values('SHOP_CART',v_hash,'yape',total,'PEN','created',v_key) returning * into ord;
  foreach sku_id in array arr loop
    select price_minor_pen into total from public.gift_products where id=sku_id;
    insert into public.shop_order_items(order_id,sku,amount_minor) values(ord.id,sku_id,total);
  end loop;
  return jsonb_build_object('ok',true,'orderId',ord.id,'status','created','amountMinor',ord.amount_minor,'currency','PEN','items',cnt,'alreadyExists',false);
end; $$;
revoke all on function public.create_shop_cart_order(jsonb,text,text) from public,anon;
grant execute on function public.create_shop_cart_order(jsonb,text,text) to public,anon,authenticated;

-- Helper: jsonb text array -> text[]
create or replace function public.jsonb_to_text_array(p jsonb)
returns text[] language sql immutable as $$
  select coalesce((select array_agg(x::text) from jsonb_array_elements_text(p) x), array[]::text[]);
$$;
