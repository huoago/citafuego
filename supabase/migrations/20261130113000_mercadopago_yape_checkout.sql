-- Enable one-time Yape payments for Peru-priced store purchases.
insert into public.catalog_prices(product_id,country_code,currency,amount_minor,billing_period,cohort,active)
select 'boost_30m','PE','PEN',699,null,'launch-2026-yape',true
where exists(select 1 from public.catalog_products where id='boost_30m' and kind='boost' and active)
  and not exists(select 1 from public.catalog_prices where product_id='boost_30m' and country_code='PE' and currency='PEN' and cohort='launch-2026-yape');

create or replace function public.start_catalog_purchase(p_product text,p_currency text,p_amount_minor integer,p_provider text default 'segpay')
returns uuid language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid();v_id uuid;begin
 if u is null then raise exception 'not_authenticated';end if;
 if p_provider not in ('segpay','mercadopago') then raise exception 'unsupported_provider';end if;
 if p_provider='segpay' and p_currency<>'USD' then raise exception 'unsupported_currency';end if;
 if p_provider='mercadopago' and p_currency<>'PEN' then raise exception 'unsupported_currency';end if;
 if not exists(select 1 from public.catalog_products cp where cp.id=p_product and cp.active and cp.kind<>'subscription') then raise exception 'invalid_product';end if;
 if not exists(select 1 from public.catalog_prices pr where pr.product_id=p_product and pr.country_code='PE' and pr.active and(pr.valid_to is null or pr.valid_to>now())and pr.currency=p_currency and pr.amount_minor=p_amount_minor)then raise exception 'invalid_price';end if;
 insert into public.purchases(user_id,product_id,provider,amount_minor,currency,status,idempotency_key)
 values(u,p_product,p_provider,p_amount_minor,p_currency,'pending','store:'||u::text||':'||p_product||':'||extract(epoch from clock_timestamp())::bigint::text)
 returning id into v_id;return v_id;
end;$$;
revoke all on function public.start_catalog_purchase(text,text,integer,text) from public,anon;
grant execute on function public.start_catalog_purchase(text,text,integer,text) to authenticated;
