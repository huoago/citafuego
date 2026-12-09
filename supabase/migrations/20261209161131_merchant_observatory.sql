-- Aggregated, consented sessions/commerce signals used by the admin observatory.
create table public.merchant_observatory_signals (
  day date not null,
  metric text not null check (metric in ('entry','cart','activity')),
  dimension text not null check (dimension in ('direct','search','social','referral','shop','astro','tools','other','cart')),
  total bigint not null default 0,
  last_at timestamptz not null default now(),
  primary key (day,metric,dimension)
);
alter table public.merchant_observatory_signals enable row level security;
revoke all on public.merchant_observatory_signals from public,anon,authenticated;

create function public.record_merchant_observatory_signal(p_metric text,p_dimension text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_service_request() then raise exception 'forbidden'; end if;
  insert into public.merchant_observatory_signals(day,metric,dimension,total)
  values((now() at time zone 'America/Lima')::date,p_metric,p_dimension,1)
  on conflict(day,metric,dimension) do update
    set total=public.merchant_observatory_signals.total+1,last_at=now();
end;
$$;
revoke all on function public.record_merchant_observatory_signal(text,text) from public,anon,authenticated;
grant execute on function public.record_merchant_observatory_signal(text,text) to service_role;

create function public.admin_merchant_observatory(p_from date,p_to date)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  today date:=(now() at time zone 'America/Lima')::date;
  first_at timestamptz;
  end_at timestamptz;
  allow_orders boolean;
begin
  if not public.admin_has_any_role(array['super_admin','finance','growth','analyst','content'])
    or not public.merchant_role_is_current(array['super_admin','finance','growth','analyst','content']) then
    raise exception 'forbidden';
  end if;
  if p_from is null or p_to is null or p_to<p_from or p_to-p_from>89 or p_to>today then
    raise exception 'invalid_period';
  end if;
  first_at:=p_from::timestamp at time zone 'America/Lima';
  end_at:=(p_to+1)::timestamp at time zone 'America/Lima';
  allow_orders:=public.admin_has_any_role(array['super_admin','finance','analyst'])
    and public.merchant_role_is_current(array['super_admin','finance','analyst']);
  return (
    with days as (
      select generate_series(p_from,p_to,interval '1 day')::date as day
    ), ranges as (
      select 'today' as span,today as first_day union all select 'week',today-6 union all select 'month',today-29
    ), orders as (
      select id,product_id,amount_minor,currency,provider,status,created_at,updated_at,
        (created_at at time zone 'America/Lima')::date as day
      from public.gift_orders where (created_at>=first_at and created_at<end_at)
        or (created_at>=(today-29)::timestamp at time zone 'America/Lima' and created_at<(today+1)::timestamp at time zone 'America/Lima')
    ), period_orders as (
      select * from orders where created_at>=first_at and created_at<end_at
    ), lines as (
      select o.day,o.status,i.sku from period_orders o
        join public.shop_order_items i on i.order_id=o.id where o.product_id='SHOP_CART'
      union all select day,status,product_id from period_orders where product_id<>'SHOP_CART'
    ), views as (
      select day,section,dimension,sku,quantity from public.merchant_daily_metrics
      where metric='page_view' and day between p_from and p_to
    ), signups as (
      select created_at,(created_at at time zone 'America/Lima')::date as day
      from auth.users where created_at>=first_at and created_at<end_at
        and not exists(select 1 from public.admin_user_roles r where r.user_id=auth.users.id)
    ), tracked as (
      select (e.occurred_at at time zone 'America/Lima')::date as day,e.user_id
      from public.analytics_events e where e.occurred_at>=first_at and e.occurred_at<end_at and e.user_id is not null
    ), signals as (
      select * from public.merchant_observatory_signals where day between p_from and p_to
    ), timeline as (
      select d.day,
        coalesce((select sum(v.quantity) from views v where v.day=d.day),0) as views,
        coalesce((select sum(v.quantity) from views v where v.day=d.day and v.dimension like '/astro/horoscopo%'),0) as horoscope,
        (select count(distinct t.user_id) from tracked t where t.day=d.day) as users,
        (select count(*) from lines l where l.day=d.day and l.status='captured') as units,
        (select count(*) from period_orders o where o.day=d.day and o.status='captured') as paid,
        coalesce((select sum(o.amount_minor) from period_orders o where o.day=d.day and o.status='captured' and o.currency='PEN'),0) as pen,
        coalesce((select sum(o.amount_minor) from period_orders o where o.day=d.day and o.status='captured' and o.currency='USD'),0) as usd
      from days d
    ), product_sales as (
      select sku,count(*) filter(where status='captured') as sold from lines group by sku
    ), product_views as (
      select sku,sum(quantity) as views from views where sku<>'' group by sku
    ), products as (
      select coalesce(v.sku,s.sku) as sku,coalesce(p.label->>'es',coalesce(v.sku,s.sku)) as name,
        coalesce(s.sold,0) as units,coalesce(v.views,0) as views
      from product_sales s full join product_views v on s.sku=v.sku
      left join public.gift_products p on p.id=coalesce(v.sku,s.sku)
      order by units desc,views desc,sku limit 8
    ), latest as (
      select updated_at as at,'order' as kind,status as label,1 as total from
        (select updated_at,status from period_orders order by updated_at desc limit 14) recent
      union all select created_at,'signup','new',1 from (select created_at from signups order by created_at desc limit 14) recent
      union all select last_at,'view',dimension,1 from signals where metric='activity'
    )
    select jsonb_build_object(
      'at',now(),
      'timeline',coalesce((select jsonb_agg(t order by t.day) from timeline t),'[]'::jsonb),
      'balances',coalesce((select jsonb_object_agg(span,jsonb_build_object(
        'PEN',coalesce((select sum(amount_minor) from orders where day between first_day and today and status='captured' and currency='PEN'),0),
        'USD',coalesce((select sum(amount_minor) from orders where day between first_day and today and status='captured' and currency='USD'),0)
      )) from ranges),'{}'::jsonb),
      'active',(select count(distinct user_id) from tracked),
      'funnels',jsonb_build_object(
        'entries',coalesce((select sum(total) from signals where metric='entry'),0),
        'productViews',coalesce((select sum(quantity) from views where sku<>''),0),
        'cart',coalesce((select sum(total) from signals where metric='cart'),0),
        'paid',(select count(*) from period_orders where status='captured')
      ),
      'paidPen',(select count(*) from period_orders where status='captured' and currency='PEN'),
      'paidUsd',(select count(*) from period_orders where status='captured' and currency='USD'),
      'sections',coalesce((select jsonb_object_agg(section,quantity) from (select section,sum(quantity) as quantity from views group by section) grouped),'{}'::jsonb),
      'sources',coalesce((select jsonb_object_agg(dimension,total) from (select dimension,sum(total) as total from signals where metric='entry' group by dimension) grouped),'{}'::jsonb),
      'products',coalesce((select jsonb_agg(p order by p.units desc,p.views desc,p.sku) from products p),'[]'::jsonb),
      'feed',coalesce((select jsonb_agg(f order by f.at desc) from (select * from latest order by at desc limit 16) f),'[]'::jsonb),
      'orders',case when allow_orders then coalesce((select jsonb_agg(o order by o.created_at desc)
        from (select id,product_id,amount_minor,currency,status,provider,created_at from period_orders order by created_at desc limit 24) o),'[]'::jsonb) else null end
    )
  );
end;
$$;
revoke all on function public.admin_merchant_observatory(date,date) from public,anon;
grant execute on function public.admin_merchant_observatory(date,date) to authenticated;
