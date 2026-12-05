-- Operational accounting snapshots. These records do not issue entitlements or change an order status.
create table public.shop_payment_observations (
  order_id uuid primary key references public.gift_orders(id),
  payment_id text not null check (payment_id ~ '^[0-9]{1,24}$'),
  environment text not null check (environment in ('live','sandbox')),
  provider_updated_at timestamptz not null,
  payment_status text not null check (payment_status in ('approved','pending','in_process','authorized','in_mediation','rejected','cancelled','refunded','charged_back')),
  captured_at timestamptz,
  gross_minor int not null check (gross_minor > 0),
  refunded_minor int check (refunded_minor between 0 and gross_minor),
  fee_minor int check (fee_minor >= 0),
  provider_net_minor int check (provider_net_minor >= 0),
  release_status text check (release_status in ('released','pending','deferred','cancelled')),
  release_at timestamptz,
  recorded_at timestamptz not null default now(),
  unique (environment,payment_id)
);
alter table public.shop_payment_observations enable row level security;
revoke all on public.shop_payment_observations from public,anon,authenticated;

create function public.record_yape_payment_observation(p_order uuid,p_payment_id text,p_amount int,p_environment text,
  p_payment_status text,p_provider_updated_at timestamptz,p_captured_at timestamptz,p_refunded_minor int,p_fee_minor int,
  p_provider_net_minor int,p_release_status text,p_release_at timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
declare order_row public.gift_orders%rowtype;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  select * into order_row from public.gift_orders where id=p_order and provider='yape' for update;
  if not found or order_row.provider_order_id is distinct from p_payment_id
    or order_row.currency is distinct from 'PEN' or order_row.amount_minor is distinct from p_amount then
    raise exception 'order_terms_mismatch';
  end if;
  insert into public.shop_payment_observations(order_id,payment_id,environment,provider_updated_at,payment_status,captured_at,gross_minor,
    refunded_minor,fee_minor,provider_net_minor,release_status,release_at)
  values(p_order,p_payment_id,p_environment,p_provider_updated_at,p_payment_status,p_captured_at,p_amount,p_refunded_minor,p_fee_minor,p_provider_net_minor,p_release_status,p_release_at)
  on conflict(order_id) do update set provider_updated_at=excluded.provider_updated_at,payment_status=excluded.payment_status,
    captured_at=coalesce(excluded.captured_at,shop_payment_observations.captured_at),refunded_minor=excluded.refunded_minor,
    fee_minor=excluded.fee_minor,provider_net_minor=excluded.provider_net_minor,release_status=excluded.release_status,
    release_at=excluded.release_at,recorded_at=now()
  where shop_payment_observations.environment=excluded.environment and shop_payment_observations.payment_id=excluded.payment_id
    and shop_payment_observations.provider_updated_at<=excluded.provider_updated_at;
  return found;
end; $$;
revoke all on function public.record_yape_payment_observation(uuid,text,int,text,text,timestamptz,timestamptz,int,int,int,text,timestamptz) from public,anon,authenticated;
grant execute on function public.record_yape_payment_observation(uuid,text,int,text,text,timestamptz,timestamptz,int,int,int,text,timestamptz) to service_role;

create function public.admin_digital_payment_snapshot(p_start timestamptz,p_end timestamptz)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not public.admin_has_any_role(array['super_admin','finance','analyst']) then raise exception 'forbidden'; end if;
  return (with orders as (
    select o.id,o.product_id,o.provider,o.currency,o.status,o.amount_minor,o.provider_order_id,o.created_at,
      x.captured_at,x.refunded_minor,x.fee_minor,x.provider_net_minor,x.release_status
    from public.gift_orders o
    left join public.shop_payment_observations x on x.order_id=o.id and x.environment='live'
    where o.created_at>=p_start and o.created_at<p_end
      and p_end>p_start and p_end-p_start<=interval '370 days'
  ), totals as (
    select provider,currency,count(*) as orders,count(*) filter(where provider_order_id is not null) as submitted,
      count(*) filter(where status='captured') as captured,count(*) filter(where status='failed') as failed,
      count(*) filter(where status='refunded') as refunded,count(*) filter(where captured_at is not null or status='captured') as ever_captured,
      coalesce(sum(amount_minor) filter(where captured_at is not null or status='captured'),0) as captured_minor,
      sum(refunded_minor) as observed_refunded_minor,sum(fee_minor) as observed_fees_minor,
      sum(provider_net_minor) as observed_net_minor,count(fee_minor) as with_fee,count(provider_net_minor) as with_net,
      count(*) filter(where release_status='released') as released
    from orders group by provider,currency
  ), recent as (
    select id,product_id,provider,currency,status,amount_minor,provider_order_id is not null as has_provider_id,
      created_at,refunded_minor,fee_minor,provider_net_minor,release_status
    from orders order by created_at desc,id limit 100
  ), products as (
    select product_id,provider,currency,count(*) as orders,count(*) filter(where status='captured') as captured,
      coalesce(sum(amount_minor) filter(where captured_at is not null or status='captured'),0) as captured_minor,
      sum(refunded_minor) as observed_refunded_minor,sum(fee_minor) as observed_fees_minor,count(fee_minor) as with_fee
    from orders group by product_id,provider,currency
  ) select jsonb_build_object('totals',coalesce((select jsonb_agg(to_jsonb(t) order by provider,currency) from totals t),'[]'::jsonb),
    'products',coalesce((select jsonb_agg(to_jsonb(p) order by product_id,provider,currency) from products p),'[]'::jsonb),
    'recent',coalesce((select jsonb_agg(to_jsonb(r) order by created_at desc,id) from recent r),'[]'::jsonb)));
end;
$$;
revoke all on function public.admin_digital_payment_snapshot(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.admin_digital_payment_snapshot(timestamptz,timestamptz) to authenticated;
