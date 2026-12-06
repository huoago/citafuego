-- Purchase history uses the same browser ownership proof as checkout and delivery.
create or replace function public.shop_list_orders(p_session text)
returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if coalesce(p_session,'') !~ '^[0-9a-fA-F-]{36}$' then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('orderId',o.id,'status',o.status,'amountMinor',o.amount_minor,
      'createdAt',o.created_at,'items',case when o.product_id='SHOP_CART' then
      coalesce((select jsonb_agg(i.sku order by i.sku) from public.shop_order_items i where i.order_id=o.id),'[]'::jsonb)
      else jsonb_build_array(o.product_id) end) order by o.created_at desc,o.id)
    from (
      select id,status,amount_minor,created_at,product_id from public.gift_orders
      where buyer_session_hash=public.gift_session_global('shop:'||p_session)
        and provider='yape' and project_id is null and currency='PEN'
      order by created_at desc,id limit 100
    ) o
  ),'[]'::jsonb);
end; $$;
revoke all on function public.shop_list_orders(text) from public,anon,authenticated;
grant execute on function public.shop_list_orders(text) to service_role;

insert into public.gift_products(id,label,price_minor_pen,price_minor_usd,kind,active)
values ('ASTRO_ZI_WEI_REPORT', '{"es":"Informe Zi Wei Dou Shu"}'::jsonb,999,0,'doc',true)
on conflict (id) do nothing;

-- These reports have verified delivery. The production merchant and checkout SKU allowlist remain separate.
update public.gift_products set active=true
where kind='doc' and id in (
  'ASTRO_YEAR_REPORT','ASTRO_BIRTH_CHART','ASTRO_COUPLE_REPORT','ASTRO_TAROT_REPORT',
  'ASTRO_NUMEROLOGY_REPORT','ASTRO_CHINESE_ZODIAC','ASTRO_BAZI_REPORT','ASTRO_FENG_SHUI_REPORT',
  'ASTRO_ICHING_BOOK','ASTRO_SELF_DISCOVERY'
) and not active;
