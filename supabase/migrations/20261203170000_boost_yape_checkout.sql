-- Allow Mercado Pago Yape transactions for the same seven-day entitlement.
alter table public.payment_orders
  drop constraint payment_orders_provider_check,
  add constraint payment_orders_provider_check check (provider in ('paypal','yape'));
alter table public.payment_transactions
  drop constraint payment_transactions_provider_check,
  add constraint payment_transactions_provider_check check (provider in ('paypal','yape'));

create or replace function public.create_yape_boost_order(p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  buyer uuid := auth.uid();
  attempt_key text := 'yape-' || p_idempotency_key;
  eligibility jsonb;
  payment_order public.payment_orders%rowtype;
begin
  if buyer is null then raise exception 'not_authenticated'; end if;
  if p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9-]{8,100}$' then
    raise exception 'invalid_idempotency_key';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('boost-yape:' || buyer::text, 0));
  select * into payment_order from public.payment_orders
    where user_id = buyer and idempotency_key = attempt_key and provider = 'yape';
  if not found then
    if (select count(*) from public.payment_orders where user_id = buyer and provider = 'yape'
        and created_at >= now() - interval '10 minutes') >= 5 then
      return jsonb_build_object('ok', false, 'error', 'too_many_payment_attempts');
    end if;
    eligibility := public.can_purchase_boost();
    if not coalesce((eligibility->>'eligible')::boolean, false) then
      return jsonb_build_object('ok', false, 'error', coalesce(eligibility->>'reason', 'not_eligible'));
    end if;
    if not exists (select 1 from public.products where id = 'BOOST_7D' and active and duration_hours = 168)
      or public.commercial_config_number('boost_duration_hours', 168) <> 168 then
      raise exception 'product_unavailable';
    end if;
    insert into public.payment_orders (user_id, product_id, provider, amount_minor, currency, status, idempotency_key)
      values (buyer, 'BOOST_7D', 'yape', 699, 'PEN', 'created', attempt_key)
      on conflict (user_id, idempotency_key) do nothing returning * into payment_order;
    if not found then
      select * into strict payment_order from public.payment_orders
        where user_id = buyer and idempotency_key = attempt_key and provider = 'yape';
    end if;
  end if;
  return jsonb_build_object('ok', true, 'orderId', payment_order.id, 'status', payment_order.status,
    'providerOrderId', payment_order.provider_order_id);
end;
$$;
revoke all on function public.create_yape_boost_order(text) from public, anon;
grant execute on function public.create_yape_boost_order(text) to authenticated;

create or replace function public.reconcile_yape_boost_payment(
  p_order uuid, p_payment_id text, p_status text, p_amount integer, p_refunded integer
) returns text language plpgsql security definer set search_path = public as $$
declare
  payment_order public.payment_orders%rowtype;
  reversal_kind text;
  next_status text;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_payment_id is null or p_payment_id !~ '^[0-9]{1,24}$' or p_amount is distinct from 699 then
    raise exception 'provider_payment_mismatch';
  end if;

  select * into payment_order from public.payment_orders where id = p_order and provider = 'yape' for update;
  if not found then return 'not_found'; end if;
  if payment_order.amount_minor <> 699 or payment_order.currency <> 'PEN' or payment_order.product_id <> 'BOOST_7D'
    or (payment_order.provider_order_id is not null and payment_order.provider_order_id <> p_payment_id) then
    raise exception 'order_terms_mismatch';
  end if;
  if payment_order.status in ('refunded', 'chargeback') then return payment_order.status; end if;

  if p_status in ('refunded', 'charged_back') or p_refunded >= p_amount then
    reversal_kind := case when p_status = 'charged_back' then 'chargeback' else 'refund' end;
    next_status := case when reversal_kind = 'chargeback' then 'chargeback' else 'refunded' end;
    if payment_order.status = 'captured' then
      insert into public.payment_transactions (order_id, provider, provider_transaction_id, kind, amount_minor, currency, status)
        values (p_order, 'yape', p_payment_id || ':' || reversal_kind, reversal_kind, 699, 'PEN', 'completed')
        on conflict (provider, provider_transaction_id) do nothing;
      update public.boost_entitlements
        set status = 'revoked', remaining_seconds = 0, expires_at = null, revoked_at = now(),
            revocation_reason = reversal_kind, updated_at = now()
        where source_type = 'payment' and source_id = p_order::text and status in ('active', 'paused', 'queued');
      perform public.reconcile_boost_entitlements(payment_order.user_id);
    end if;
    update public.payment_orders set status = next_status, provider_order_id = p_payment_id, refunded_at = now()
      where id = p_order;
    return next_status;
  end if;

  if p_status = 'approved' then
    if payment_order.status = 'captured' then return 'captured'; end if;
    insert into public.payment_transactions (order_id, provider, provider_transaction_id, kind, amount_minor, currency, status)
      values (p_order, 'yape', p_payment_id, 'capture', 699, 'PEN', 'completed');
    update public.payment_orders set status = 'captured', provider_order_id = p_payment_id,
      captured_at = now(), failure_reason = null where id = p_order;
    perform public.grant_boost_entitlement(payment_order.user_id, 'payment', p_order::text, 'BOOST_7D',
      168, public.commercial_config_number('paid_priority_weight', 2.5), null,
      jsonb_build_object('provider', 'yape', 'captureId', p_payment_id));
    insert into public.user_notifications (user_id, kind, title, body, href)
      values (payment_order.user_id, 'boost', 'Pago confirmado · impulso de 7 días',
        'Recibimos S/6.99 por Yape. Tu impulso se activará según la cola.', '/me/boost');
    return 'captured';
  end if;

  if payment_order.status in ('captured', 'failed') then return payment_order.status; end if;
  if p_status in ('rejected','cancelled') then
    update public.payment_orders set status = 'failed', provider_order_id = p_payment_id, failure_reason = p_status
      where id = p_order;
    return 'failed';
  end if;
  update public.payment_orders set status = 'processing', provider_order_id = p_payment_id where id = p_order;
  return 'processing';
end;
$$;
revoke all on function public.reconcile_yape_boost_payment(uuid,text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.reconcile_yape_boost_payment(uuid,text,text,integer,integer) to service_role;

CREATE OR REPLACE FUNCTION public.attach_paypal_order(p_order uuid, p_provider_order_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid:=auth.uid(); v_order public.payment_orders%rowtype;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_provider_order_id is null or char_length(trim(p_provider_order_id))<8 then raise exception 'invalid_provider_order'; end if;
  select * into v_order from public.payment_orders o where o.id=p_order and o.user_id=u and o.provider='paypal' for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.status not in ('created','approved') then raise exception 'order_not_attachable'; end if;
  if v_order.provider_order_id is not null and v_order.provider_order_id<>p_provider_order_id then raise exception 'provider_order_mismatch'; end if;
  update public.payment_orders set provider_order_id=p_provider_order_id,status='approved',updated_at=now() where id=v_order.id;
  return jsonb_build_object('ok',true,'orderId',v_order.id,'status','approved');
end; $function$;

CREATE OR REPLACE FUNCTION public.admin_get_commercial_dashboard(p_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d int:=least(greatest(coalesce(p_days,30),1),365);
  v jsonb;
begin
  if not public.admin_has_any_role(array['super_admin','finance','analyst','growth']) then raise exception 'forbidden'; end if;
  with orders as (
    select * from public.payment_orders where created_at>=now()-make_interval(days=>d)
  ), paid as (
    select * from orders where status in ('captured','refunded','chargeback') and captured_at is not null
  ), tx as (
    select t.* from public.payment_transactions t join orders o on o.id=t.order_id
  )
  select jsonb_build_object(
    'days',d,
    'orders',jsonb_build_object(
      'today',(select count(*) from orders where created_at>=(date_trunc('day',now() at time zone 'America/Lima') at time zone 'America/Lima')),
      'week',(select count(*) from orders where created_at>=now()-interval '7 days'),
      'month',(select count(*) from orders where created_at>=(date_trunc('month',now() at time zone 'America/Lima') at time zone 'America/Lima')),
      'total',(select count(*) from orders),
      'captured',(select count(*) from paid),
      'failed',(select count(*) from orders where status in ('failed','cancelled','expired')),
      'pending',(select count(*) from orders where status in ('created','approved','processing')),
      'successRate',case when (select count(*) from orders)>0 then round((select count(*) from paid)::numeric*100/(select count(*) from orders),2) else null end
    ),
    'revenue',jsonb_build_object(
      'grossMinor',(select coalesce(sum(amount_minor),0) from paid where currency='USD'),
      'refundedMinor',(select coalesce(sum(amount_minor),0) from tx where currency='USD' and kind='refund' and status='completed'),
      'chargebackMinor',(select coalesce(sum(amount_minor),0) from tx where currency='USD' and kind='chargeback' and status='completed'),
      'netMinor',(select coalesce(sum(amount_minor),0) from paid where currency='USD')-(select coalesce(sum(amount_minor),0) from tx where currency='USD' and kind in ('refund','chargeback') and status='completed'),
      'paypalFeesMinor',null,
      'feesKnown',false,
      'currency','USD'
    ),
    'yapeRevenue',jsonb_build_object(
      'grossMinor',(select coalesce(sum(amount_minor),0) from paid where currency='PEN'),
      'refundedMinor',(select coalesce(sum(amount_minor),0) from tx where currency='PEN' and kind='refund' and status='completed'),
      'chargebackMinor',(select coalesce(sum(amount_minor),0) from tx where currency='PEN' and kind='chargeback' and status='completed'),
      'netMinor',(select coalesce(sum(amount_minor),0) from paid where currency='PEN')-
        (select coalesce(sum(amount_minor),0) from tx where currency='PEN' and kind in ('refund','chargeback') and status='completed')
    ),
    'payers',jsonb_build_object(
      'firstTime',(select count(*) from (select user_id from paid group by user_id having count(*)=1) x),
      'repeat',(select count(*) from (select user_id from paid group by user_id having count(*)>1) x),
      'unique',(select count(distinct user_id) from paid)
    ),
    'entitlements',jsonb_build_object(
      'active',(select count(*) from public.boost_entitlements where status='active' and expires_at>now()),
      'paidActive',(select count(*) from public.boost_entitlements where status='active' and expires_at>now() and boost_type='paid_7d'),
      'referralActive',(select count(*) from public.boost_entitlements where status='active' and expires_at>now() and boost_type='referral_3d'),
      'queued',(select count(*) from public.boost_entitlements where status in ('queued','paused')),
      'paidQueued',(select count(*) from public.boost_entitlements where status in ('queued','paused') and boost_type='paid_7d'),
      'zeroImpressionPaid',(
        select count(*) from public.boost_entitlements e
        where e.status='active' and e.boost_type='paid_7d' and e.expires_at>now()
          and not exists(select 1 from public.profile_impressions i where i.profile_user_id=e.user_id and i.is_valid and i.occurred_at>=e.start_at)
      )
    ),
    'referrals',jsonb_build_object(
      'total',(select count(*) from public.referrals where created_at>=now()-make_interval(days=>d)),
      'pending',(select count(*) from public.referrals where status='pending'),
      'qualified',(select count(*) from public.referrals where status='qualified' and qualified_at>=now()-make_interval(days=>d)),
      'rejected',(select count(*) from public.referrals where status='rejected' and rejected_at>=now()-make_interval(days=>d)),
      'fraud',(select count(*) from public.referrals where status='fraud' and created_at>=now()-make_interval(days=>d)),
      'capped',(select count(*) from public.referrals where status='capped' and created_at>=now()-make_interval(days=>d)),
      'rewardsGranted',(select count(*) from public.referral_rewards where granted_at>=now()-make_interval(days=>d)),
      'rewardHours',(select coalesce(sum(duration_hours),0) from public.referral_rewards where granted_at>=now()-make_interval(days=>d)),
      'conversionRate',case when (select count(*) from public.referrals where created_at>=now()-make_interval(days=>d))>0
        then round((select count(*) from public.referrals where status='qualified' and created_at>=now()-make_interval(days=>d))::numeric*100/(select count(*) from public.referrals where created_at>=now()-make_interval(days=>d)),2)
        else null end,
      'invitedActive7',(select count(distinct r.invited_user_id) from public.referrals r join public.profiles p on p.id=r.invited_user_id where r.created_at>=now()-make_interval(days=>d) and p.last_active_at>=now()-interval '7 days'),
      'invitedPayers',(select count(distinct r.invited_user_id) from public.referrals r join public.payment_orders o on o.user_id=r.invited_user_id and o.status='captured' where r.created_at>=now()-make_interval(days=>d))
    ),
    'recommendations',jsonb_build_object(
      'avgPaidImpressions',(select round(coalesce(avg(c),0),2) from (select count(i.id) c from public.boost_entitlements e left join public.profile_impressions i on i.profile_user_id=e.user_id and i.is_valid and i.occurred_at>=e.start_at and i.occurred_at<=coalesce(e.expires_at,now()) where e.boost_type='paid_7d' and e.status in ('active','expired','paused') group by e.id) x),
      'avgReferralImpressions',(select round(coalesce(avg(c),0),2) from (select count(i.id) c from public.boost_entitlements e left join public.profile_impressions i on i.profile_user_id=e.user_id and i.is_valid and i.occurred_at>=e.start_at and i.occurred_at<=coalesce(e.expires_at,now()) where e.boost_type='referral_3d' and e.status in ('active','expired','paused') group by e.id) x),
      'avgNormalImpressions',(select round(coalesce(avg(c),0),2) from (select count(i.id) c from public.profiles p left join public.profile_impressions i on i.profile_user_id=p.id and i.is_valid and i.occurred_at>=now()-interval '7 days' where p.status='active' and not exists(select 1 from public.boost_entitlements e where e.user_id=p.id and e.status in ('active','paused')) group by p.id) x),
      'likesPer1000',(select case when count(*)=0 then null else round((select count(*) from public.interactions where action in ('like','superfuego') and created_at>=now()-make_interval(days=>d))::numeric*1000/count(*),2) end from public.profile_impressions where is_valid and occurred_at>=now()-make_interval(days=>d)),
      'matchesPer1000',(select case when count(*)=0 then null else round((select count(*) from public.matches where status='active' and matched_at>=now()-make_interval(days=>d))::numeric*1000/count(*),2) end from public.profile_impressions where is_valid and occurred_at>=now()-make_interval(days=>d)),
      'activeCandidateThreshold',coalesce(public.commercial_config_number('min_active_candidates',30),30),
      'boostedPageRatio',coalesce(public.commercial_config_number('boosted_page_ratio',0.40),0.40)
    ),
    'districts',(
      select coalesce(jsonb_agg(jsonb_build_object('district',district,'activeProfiles',total,'withApprovedPhoto',with_photo) order by total desc),'[]'::jsonb)
      from (
        select coalesce(nullif(trim(p.district),''),'Sin distrito') district,count(*)::int total,
          count(*) filter(where exists(select 1 from public.profile_photos ph where ph.user_id=p.id and ph.status='approved'))::int with_photo
        from public.profiles p where p.status='active' and p.country_code='PE' and lower(p.city)='lima'
        group by 1 order by 2 desc limit 20
      ) x
    ),
    'anomalies',jsonb_build_object(
      'activePaidWithoutImpressions',(
        select count(*) from public.boost_entitlements e
        where e.status='active' and e.boost_type='paid_7d' and e.expires_at>now() and e.start_at<now()-make_interval(hours=>coalesce(public.commercial_config_number('recommendation_anomaly_zero_impression_hours',24),24)::int)
          and not exists(select 1 from public.profile_impressions i where i.profile_user_id=e.user_id and i.is_valid and i.occurred_at>=e.start_at)
      ),
      'failedWebhooks24h',(select count(*) from public.webhook_events where status='failed' and created_at>=now()-interval '24 hours'),
      'pendingOrdersOlderThan1h',(select count(*) from public.payment_orders where status in ('created','approved','processing') and created_at<now()-interval '1 hour')
    ),
    'config',(select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) from public.commercial_config),
    'generatedAt',now()
  ) into v;
  return v;
end; $function$;
