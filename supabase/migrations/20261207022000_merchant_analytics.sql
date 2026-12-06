create table public.merchant_daily_metrics(
  day date not null,
  metric text not null check(metric in ('page_view','ad_view','ad_click')),
  section text not null check(length(section) between 1 and 50),
  dimension text not null check(length(dimension) between 1 and 125),
  sku text not null default '' check(length(sku)<=64),
  quantity bigint not null default 0 check(quantity>=0),
  primary key(day,metric,dimension)
);
alter table public.merchant_daily_metrics enable row level security;
revoke all on public.merchant_daily_metrics from public,anon,authenticated;

create function public.record_merchant_metric(p_metric text,p_section text,p_dimension text,p_sku text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_service_request() then raise exception 'forbidden'; end if;
  if (p_metric='page_view' and p_dimension !~ '^/([a-z0-9-]+(/[a-z0-9-]+)?)?$')
    or (p_metric in ('ad_click','ad_view') and (p_section<>'ads' or p_dimension !~ '^[a-z0-9-]{3,64}$'))
    or (p_sku<>'' and not exists(select 1 from public.gift_products p where p.id=p_sku))
    then return; end if;
  insert into public.merchant_daily_metrics(day,metric,section,dimension,sku,quantity)
  values((now() at time zone 'America/Lima')::date,p_metric,p_section,p_dimension,p_sku,1)
  on conflict (day,metric,dimension) do update set quantity=public.merchant_daily_metrics.quantity+1;
end; $$;
revoke all on function public.record_merchant_metric(text,text,text,text) from public,anon,authenticated;
grant execute on function public.record_merchant_metric(text,text,text,text) to service_role;

create function public.admin_merchant_analytics(p_days integer)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare today date:=(now() at time zone 'America/Lima')::date; first_day date;
begin
  if not public.admin_has_any_role(array['super_admin','finance','growth','analyst','content'])
    or not public.merchant_role_is_current(array['super_admin','finance','growth','analyst','content']) then raise exception 'forbidden'; end if;
  if p_days is null or p_days not in (7,30,90) then raise exception 'invalid_days'; end if;
  first_day:=today-p_days+1;
  return (
    with traffic as (
      select * from public.merchant_daily_metrics where day between first_day and today
    ), orders as (
      select g.*, (g.created_at at time zone 'America/Lima')::date as day
      from public.gift_orders g where g.currency='PEN' and g.created_at>=first_day::timestamp at time zone 'America/Lima'
        and (g.product_id='SHOP_CART' or exists(select 1 from public.gift_products p where p.id=g.product_id))
    ), lines as (
      select o.day,o.status,i.sku,i.amount_minor from orders o join public.shop_order_items i on i.order_id=o.id where o.product_id='SHOP_CART'
      union all select o.day,o.status,o.product_id,o.amount_minor from orders o where o.product_id<>'SHOP_CART'
    ), pages as (
      select dimension,section,sum(quantity) as views from traffic where metric='page_view' group by dimension,section
    ), product_traffic as (
      select sku,sum(quantity) as views from traffic where metric='page_view' and sku<>'' group by sku
    ), product_sales as (
      select sku,count(*) filter(where status='captured') as sold,count(*) filter(where status='refunded') as refunded,
        coalesce(sum(amount_minor) filter(where status='captured'),0) as gross from lines group by sku
    ), timeline as (
      select d.day,coalesce(v.views,0) as views,coalesce(s.ordered,0) as orders
      from (select generate_series(first_day,today,interval '1 day')::date as day) d
      left join (select day,sum(quantity) as views from traffic where metric='page_view' group by day) v on v.day=d.day
      left join (select day,count(*) as ordered from orders where status='captured' group by day) s on s.day=d.day
    )
    select jsonb_build_object(
      'summary',jsonb_build_object(
        'views',coalesce((select sum(views) from pages),0),
        'productViews',coalesce((select sum(views) from product_traffic),0),
        'orders',(select count(*) from orders),
        'paid',(select count(*) from orders where status='captured'),
        'refunded',(select count(*) from orders where status='refunded'),
        'units',(select count(*) from lines where status='captured'),
        'gross',coalesce((select sum(amount_minor) from orders where status='captured'),0),
        'adViews',coalesce((select sum(quantity) from traffic where metric='ad_view'),0),
        'adClicks',coalesce((select sum(quantity) from traffic where metric='ad_click'),0)
      ),
      'timeline',(select coalesce(jsonb_agg(t order by t.day),'[]'::jsonb) from timeline t),
      'pages',(select coalesce(jsonb_agg(p order by p.views desc,p.dimension),'[]'::jsonb) from pages p),
      'sections',(select coalesce(jsonb_agg(s order by s.views desc,s.section),'[]'::jsonb) from (select section,sum(views) as views from pages group by section) s),
      'products',(select coalesce(jsonb_agg(s order by s.sold desc,s.views desc,s.sku),'[]'::jsonb) from (
        select p.id as sku,coalesce(p.label->>'es',p.id) as name,
          coalesce(t.views,0) as views,coalesce(s.sold,0) as sold,coalesce(s.refunded,0) as refunded,coalesce(s.gross,0) as gross
        from public.gift_products p left join product_traffic t on t.sku=p.id left join product_sales s on s.sku=p.id
        where p.id<>'SHOP_CART' and (p.price_minor_pen>0 or s.sku is not null)
      ) s)
    )
  );
end; $$;
revoke all on function public.admin_merchant_analytics(integer) from public,anon;
grant execute on function public.admin_merchant_analytics(integer) to authenticated;
