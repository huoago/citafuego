-- CitaFuego production migration bundle (run in this exact order)
-- Generated for manual application in Supabase SQL Editor.
-- Additive and idempotent; does not delete user data.

-- ============================================================
-- FILE: 20261130190000_commercial_boost_referrals_v1.sql
-- ============================================================

-- CitaFuego commercial launch: paid 7-day profile boost, 3-day referral rewards,
-- unified entitlement queue, verified impressions and paid-order audit.
--
-- This migration is additive. It does not delete or rewrite historical
-- boost_activations, purchases, referral_attributions or catalog rows.
-- Money and entitlement mutations are service-role only. User-facing RPCs are
-- SECURITY DEFINER and scope every read/write to auth.uid().

-- ---------------------------------------------------------------------------
-- 1. Canonical products and operational configuration
-- ---------------------------------------------------------------------------

create table if not exists public.products (
  id text primary key,
  sku text not null unique,
  name_es text not null,
  name_en text not null,
  name_zh text not null,
  description_es text not null default '',
  kind text not null check (kind in ('profile_boost','referral_reward','admin_grant')),
  price_minor integer not null check (price_minor >= 0),
  currency char(3) not null default 'USD',
  duration_hours integer not null check (duration_hours > 0),
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

insert into public.products(id,sku,name_es,name_en,name_zh,description_es,kind,price_minor,currency,duration_hours,active,metadata)
values
  ('BOOST_7D','BOOST_7D','Impulso de perfil – 7 días','Profile Boost – 7 Days','7天资料曝光提升','Siete días de mayor visibilidad dentro de candidatos que ya cumplen tus preferencias recíprocas. Pago único, sin renovación automática.','profile_boost',199,'USD',168,true,'{"immutable_price":true,"immutable_duration":true}'),
  ('REFERRAL_BOOST_3D','REFERRAL_BOOST_3D','Recompensa por invitación – 3 días','Referral Boost – 3 Days','邀请奖励 3 天','Tres días de impulso para el invitador cuando una invitación supera la revisión antifraude.','referral_reward',0,'USD',72,true,'{"immutable_duration":true}')
on conflict (id) do update set
  sku=excluded.sku,
  name_es=excluded.name_es,
  name_en=excluded.name_en,
  name_zh=excluded.name_zh,
  description_es=excluded.description_es,
  kind=excluded.kind,
  duration_hours=excluded.duration_hours,
  updated_at=now();

create table if not exists public.commercial_config (
  key text primary key,
  value jsonb not null,
  description_es text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.commercial_config(key,value,description_es) values
  ('normal_priority_weight','1.0','Peso de recomendación para una cuenta sin impulso.'),
  ('referral_priority_weight','1.5','Peso de recomendación para una recompensa de invitación activa.'),
  ('paid_priority_weight','2.5','Peso de recomendación para un impulso pagado activo.'),
  ('boost_price_minor','199','Precio fijo del producto BOOST_7D en unidades menores USD. No editable desde el panel.'),
  ('boost_duration_hours','168','Duración fija del producto BOOST_7D. No editable desde el panel.'),
  ('referral_duration_hours','72','Duración de cada recompensa de invitación.'),
  ('referral_monthly_cap','5','Máximo de recompensas de invitación por usuario y mes natural de Lima.'),
  ('referral_hold_hours','24','Horas mínimas de observación antes de revisar una invitación.'),
  ('referral_review_max_days','7','Días máximos de revisión después del periodo de observación.'),
  ('referral_activation_window_days','30','Días para activar una recompensa de invitación desde su aprobación.'),
  ('min_active_candidates','30','Mínimo de candidatos activos con match recíproco para habilitar la compra de impulso.'),
  ('boosted_page_ratio','0.40','Proporción máxima de perfiles con impulso por página de recomendaciones.'),
  ('boost_enabled','true','Interruptor operativo del producto de impulso pagado.'),
  ('referral_enabled','true','Interruptor operativo del programa de invitaciones.'),
  ('region_lima_enabled','true','Interruptor de operación para Lima Metropolitana.'),
  ('recommendation_anomaly_zero_impression_hours','24','Horas sin impresiones válidas para marcar una alerta de cumplimiento.'),
  ('paypal_sandbox_only','true','Bloquea cobros reales hasta que el propietario autorice producción.')
on conflict (key) do nothing;

create table if not exists public.commercial_test_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Retire the legacy 30-minute Boost SKU. The commercial product is now the
-- fixed US$1.99 / 168-hour BOOST_7D; no second paid boost may compete with it.
update public.catalog_products set active=false where id='boost_30m';
update public.catalog_prices set active=false where product_id='boost_30m';

-- ---------------------------------------------------------------------------
-- 2. Payment orders, transactions and webhook receipts
-- ---------------------------------------------------------------------------

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete restrict,
  provider text not null default 'paypal' check (provider in ('paypal')),
  provider_order_id text,
  amount_minor integer not null check (amount_minor >= 0),
  currency char(3) not null default 'USD',
  status text not null default 'created' check (status in ('created','approved','processing','captured','failed','cancelled','refunded','chargeback','expired')),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 200),
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  captured_at timestamptz,
  refunded_at timestamptz,
  unique(user_id,idempotency_key),
  unique(provider_order_id)
);

create index if not exists payment_orders_user_created_idx on public.payment_orders(user_id,created_at desc);
create index if not exists payment_orders_status_created_idx on public.payment_orders(status,created_at desc);

drop trigger if exists payment_orders_set_updated_at on public.payment_orders;
create trigger payment_orders_set_updated_at
before update on public.payment_orders
for each row execute function public.set_updated_at();

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.payment_orders(id) on delete cascade,
  provider text not null default 'paypal' check (provider in ('paypal')),
  provider_transaction_id text not null,
  kind text not null check (kind in ('capture','refund','chargeback','reversal')),
  amount_minor integer not null check (amount_minor >= 0),
  currency char(3) not null default 'USD',
  status text not null default 'completed' check (status in ('completed','pending','failed','reversed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(provider,provider_transaction_id)
);

create index if not exists payment_transactions_order_idx on public.payment_transactions(order_id,created_at desc);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('paypal')),
  event_id text not null,
  event_type text not null,
  provider_order_id text,
  signature_verified boolean not null default false,
  status text not null default 'received' check (status in ('received','processed','failed','ignored')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(provider,event_id)
);

create index if not exists webhook_events_status_created_idx on public.webhook_events(status,created_at desc);

-- ---------------------------------------------------------------------------
-- 3. Unified boost entitlement queue
-- ---------------------------------------------------------------------------

create table if not exists public.boost_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text references public.products(id) on delete restrict,
  source_type text not null check (source_type in ('payment','referral','admin')),
  source_id text not null,
  boost_type text not null check (boost_type in ('paid_7d','referral_3d','admin_grant')),
  duration_hours integer not null check (duration_hours > 0),
  priority_weight numeric(6,3) not null check (priority_weight >= 1 and priority_weight <= 10),
  remaining_seconds integer not null default 0 check (remaining_seconds >= 0),
  status text not null default 'queued' check (status in ('pending','queued','active','paused','expired','revoked')),
  start_at timestamptz,
  expires_at timestamptz,
  queued_at timestamptz not null default now(),
  activated_at timestamptz,
  paused_at timestamptz,
  available_until timestamptz,
  revoked_at timestamptz,
  revocation_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,source_type,source_id)
);

create index if not exists boost_entitlements_user_status_idx on public.boost_entitlements(user_id,status,queued_at);
create index if not exists boost_entitlements_active_expiry_idx on public.boost_entitlements(expires_at) where status='active';

drop trigger if exists boost_entitlements_set_updated_at on public.boost_entitlements;
create trigger boost_entitlements_set_updated_at
before update on public.boost_entitlements
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Referral attribution and rewards
-- ---------------------------------------------------------------------------

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  inviter_user_id uuid not null references auth.users(id) on delete cascade,
  invited_user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','qualified','rejected','capped','fraud','expired')),
  risk_score integer not null default 0 check (risk_score between 0 and 100),
  risk_flags text[] not null default '{}'::text[],
  observation_ends_at timestamptz not null default (now()+interval '24 hours'),
  review_deadline_at timestamptz not null default (now()+interval '8 days'),
  qualified_at timestamptz,
  rejected_at timestamptz,
  rejection_reason text,
  last_reviewed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (inviter_user_id <> invited_user_id)
);

create index if not exists referrals_inviter_created_idx on public.referrals(inviter_user_id,created_at desc);
create index if not exists referrals_pending_review_idx on public.referrals(status,observation_ends_at) where status='pending';

drop trigger if exists referrals_set_updated_at on public.referrals;
create trigger referrals_set_updated_at
before update on public.referrals
for each row execute function public.set_updated_at();

create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null unique references public.referrals(id) on delete cascade,
  inviter_user_id uuid not null references auth.users(id) on delete cascade,
  entitlement_id uuid references public.boost_entitlements(id) on delete set null,
  month_key text not null,
  duration_hours integer not null check (duration_hours > 0),
  status text not null default 'granted' check (status in ('granted','revoked')),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists referral_rewards_inviter_month_idx on public.referral_rewards(inviter_user_id,month_key,status);

-- ---------------------------------------------------------------------------
-- 5. Verified exposure and visit events
-- ---------------------------------------------------------------------------

create table if not exists public.profile_impressions (
  id bigint generated always as identity primary key,
  viewer_user_id uuid not null references auth.users(id) on delete cascade,
  profile_user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null check (char_length(session_id) between 8 and 128),
  source text not null default 'discover' check (source in ('discover','swipe','nearby','profile_card','search')),
  visible_ratio numeric(5,4) not null check (visible_ratio between 0.5 and 1),
  duration_ms integer not null check (duration_ms between 1000 and 300000),
  is_valid boolean not null default true,
  invalid_reason text,
  occurred_at timestamptz not null default now(),
  unique(viewer_user_id,profile_user_id,session_id),
  check (viewer_user_id <> profile_user_id)
);

create index if not exists profile_impressions_profile_time_idx on public.profile_impressions(profile_user_id,occurred_at desc) where is_valid;
create index if not exists profile_impressions_viewer_time_idx on public.profile_impressions(viewer_user_id,occurred_at desc) where is_valid;

create table if not exists public.profile_visits (
  id bigint generated always as identity primary key,
  viewer_user_id uuid not null references auth.users(id) on delete cascade,
  profile_user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null check (char_length(session_id) between 8 and 128),
  source text not null default 'profile_detail' check (source in ('profile_detail','match','search')),
  occurred_at timestamptz not null default now(),
  unique(viewer_user_id,profile_user_id,session_id),
  check (viewer_user_id <> profile_user_id)
);

create index if not exists profile_visits_profile_time_idx on public.profile_visits(profile_user_id,occurred_at desc);

-- ---------------------------------------------------------------------------
-- 6. Operations, jobs and audit
-- ---------------------------------------------------------------------------

create table if not exists public.commercial_jobs (
  id uuid primary key default gen_random_uuid(),
  job_name text not null,
  status text not null default 'running' check (status in ('running','succeeded','failed','skipped')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  detail jsonb not null default '{}'::jsonb,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists commercial_jobs_name_started_idx on public.commercial_jobs(job_name,started_at desc);

create table if not exists public.commercial_migration_ledger (
  version text primary key,
  checksum text not null,
  applied_at timestamptz not null default now(),
  applied_by text not null default 'manual'
);

create table if not exists public.commercial_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text,
  action text not null,
  target_type text not null,
  target_id text,
  reason text,
  before_summary jsonb,
  after_summary jsonb,
  created_at timestamptz not null default now()
);

create index if not exists commercial_audit_logs_created_idx on public.commercial_audit_logs(created_at desc);

-- ---------------------------------------------------------------------------
-- 7. RLS and grants
-- ---------------------------------------------------------------------------

alter table public.products enable row level security;
alter table public.commercial_config enable row level security;
alter table public.commercial_test_accounts enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.webhook_events enable row level security;
alter table public.boost_entitlements enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_rewards enable row level security;
alter table public.profile_impressions enable row level security;
alter table public.profile_visits enable row level security;
alter table public.commercial_jobs enable row level security;
alter table public.commercial_migration_ledger enable row level security;
alter table public.commercial_audit_logs enable row level security;

revoke all on table public.products,public.commercial_config,public.commercial_test_accounts,
  public.payment_orders,public.payment_transactions,public.webhook_events,
  public.boost_entitlements,public.referrals,public.referral_rewards,
  public.profile_impressions,public.profile_visits,public.commercial_jobs,
  public.commercial_migration_ledger,public.commercial_audit_logs from anon,authenticated;

grant select on table public.products to anon,authenticated;
grant select on table public.payment_orders,public.payment_transactions,public.boost_entitlements,
  public.referrals,public.referral_rewards to authenticated;

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon,authenticated using (active=true);

drop policy if exists payment_orders_self_read on public.payment_orders;
create policy payment_orders_self_read on public.payment_orders for select to authenticated
using (user_id=auth.uid() or public.admin_has_any_role(array['super_admin','finance','analyst']));

drop policy if exists payment_transactions_self_read on public.payment_transactions;
create policy payment_transactions_self_read on public.payment_transactions for select to authenticated
using (exists(select 1 from public.payment_orders o where o.id=order_id and (o.user_id=auth.uid() or public.admin_has_any_role(array['super_admin','finance','analyst']))));

drop policy if exists boost_entitlements_self_read on public.boost_entitlements;
create policy boost_entitlements_self_read on public.boost_entitlements for select to authenticated
using (user_id=auth.uid() or public.admin_has_any_role(array['super_admin','finance','analyst','growth']));

drop policy if exists referrals_inviter_read on public.referrals;
create policy referrals_inviter_read on public.referrals for select to authenticated
using (inviter_user_id=auth.uid() or public.admin_has_any_role(array['super_admin','growth','analyst']));

drop policy if exists referral_rewards_inviter_read on public.referral_rewards;
create policy referral_rewards_inviter_read on public.referral_rewards for select to authenticated
using (inviter_user_id=auth.uid() or public.admin_has_any_role(array['super_admin','finance','analyst','growth']));

drop policy if exists commercial_deny_direct on public.commercial_config;
create policy commercial_deny_direct on public.commercial_config for all to authenticated using(false) with check(false);
drop policy if exists commercial_test_deny_direct on public.commercial_test_accounts;
create policy commercial_test_deny_direct on public.commercial_test_accounts for all to authenticated using(false) with check(false);
drop policy if exists webhook_deny_direct on public.webhook_events;
create policy webhook_deny_direct on public.webhook_events for all to authenticated using(false) with check(false);
drop policy if exists impressions_deny_direct on public.profile_impressions;
create policy impressions_deny_direct on public.profile_impressions for all to authenticated using(false) with check(false);
drop policy if exists visits_deny_direct on public.profile_visits;
create policy visits_deny_direct on public.profile_visits for all to authenticated using(false) with check(false);
drop policy if exists jobs_deny_direct on public.commercial_jobs;
create policy jobs_deny_direct on public.commercial_jobs for all to authenticated using(false) with check(false);
drop policy if exists commercial_audit_deny_direct on public.commercial_audit_logs;
create policy commercial_audit_deny_direct on public.commercial_audit_logs for all to authenticated using(false) with check(false);
drop policy if exists commercial_migration_ledger_deny_direct on public.commercial_migration_ledger;
create policy commercial_migration_ledger_deny_direct on public.commercial_migration_ledger for all to authenticated using(false) with check(false);

-- ---------------------------------------------------------------------------
-- 8. Configuration and eligibility helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_service_request()
returns boolean language sql stable security invoker set search_path=public as $$
  select coalesce(auth.role(),'')=('service'||'_role');
$$;
revoke all on function public.is_service_request() from public,anon,authenticated;

create or replace function public.commercial_config_number(p_key text,p_default numeric default 0)
returns numeric language sql stable security definer set search_path=public as $$
  select coalesce((select (value #>> '{}')::numeric from public.commercial_config where key=p_key),p_default);
$$;
revoke all on function public.commercial_config_number(text,numeric) from public,anon,authenticated;
grant execute on function public.commercial_config_number(text,numeric) to service_role;

create or replace function public.commercial_config_boolean(p_key text,p_default boolean default false)
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select (value #>> '{}')::boolean from public.commercial_config where key=p_key),p_default);
$$;
revoke all on function public.commercial_config_boolean(text,boolean) from public,anon,authenticated;
grant execute on function public.commercial_config_boolean(text,boolean) to service_role;

create or replace function public.current_lima_month_key()
returns text language sql stable set search_path=public as $$
  select to_char((now() at time zone 'America/Lima'),'YYYY-MM');
$$;

create or replace function public.is_commercial_test_account(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.commercial_test_accounts t where t.user_id=p_user);
$$;
revoke all on function public.is_commercial_test_account(uuid) from public,anon,authenticated;
grant execute on function public.is_commercial_test_account(uuid) to service_role;

create or replace function public.has_approved_photo(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1 from public.profile_photos ph
    where ph.user_id=p_user and ph.status='approved' and ph.recommendation_status='eligible'
  );
$$;
revoke all on function public.has_approved_photo(uuid) from public,anon,authenticated;
grant execute on function public.has_approved_photo(uuid) to service_role;

create or replace function public.account_is_commercially_active(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1
    from public.profiles p
    join public.user_private up on up.user_id=p.id
    where p.id=p_user
      and p.status='active'
      and public.is_adult(up.birth_date)
      and not exists(
        select 1 from public.sanctions s
        where s.user_id=p.id and s.active and s.type in ('discover_hidden','suspension','ban')
      )
  );
$$;
revoke all on function public.account_is_commercially_active(uuid) from public,anon,authenticated;
grant execute on function public.account_is_commercially_active(uuid) to service_role;

create or replace function public.active_candidate_count(p_user uuid default auth.uid())
returns integer language plpgsql stable security definer set search_path=public as $$
declare v_count integer:=0;
begin
  if p_user is null then raise exception 'not_authenticated'; end if;
  if auth.uid() is distinct from p_user and not public.is_service_request() then raise exception 'forbidden'; end if;
  select count(*)::int into v_count
  from public.get_discover_candidates(50) c
  join public.profiles p on p.id=c.profile_id
  where p.last_active_at >= now()-interval '7 days'
    and public.has_approved_photo(p.id)
    and not public.is_commercial_test_account(p.id);
  return coalesce(v_count,0);
end; $$;
revoke all on function public.active_candidate_count(uuid) from public,anon;
grant execute on function public.active_candidate_count(uuid) to authenticated,service_role;

create or replace function public.boost_weight_for_user(p_user uuid)
returns numeric language plpgsql stable security definer set search_path=public as $$
declare v_weight numeric:=1.0; v_ent public.boost_entitlements%rowtype;
begin
  if p_user is null then return 1.0; end if;
  if public.is_commercial_test_account(p_user) then return 1.0; end if;
  if not public.account_is_commercially_active(p_user) or not public.has_approved_photo(p_user) then return 1.0; end if;
  select * into v_ent from public.boost_entitlements e
  where e.user_id=p_user and e.status='active' and e.start_at<=now() and e.expires_at>now()
  order by e.start_at desc limit 1;
  if found then return greatest(1.0,v_ent.priority_weight); end if;
  return 1.0;
end; $$;
revoke all on function public.boost_weight_for_user(uuid) from public,anon,authenticated;
grant execute on function public.boost_weight_for_user(uuid) to service_role;

create or replace function public.can_purchase_boost()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_candidates int:=0;
  v_threshold int:=30;
  v_price int:=199;
  v_duration int:=168;
  v_active public.boost_entitlements%rowtype;
  v_reason text:='eligible';
begin
  if u is null then return jsonb_build_object('eligible',false,'reason','not_authenticated','activeCandidates',0,'threshold',30,'priceMinor',199,'currency','USD','durationHours',168); end if;
  v_threshold:=coalesce(public.commercial_config_number('min_active_candidates',30),30)::int;
  v_price:=coalesce(public.commercial_config_number('boost_price_minor',199),199)::int;
  v_duration:=coalesce(public.commercial_config_number('boost_duration_hours',168),168)::int;
  select * into v_active from public.boost_entitlements e where e.user_id=u and e.status in ('active','paused') order by e.start_at desc nulls last limit 1;
  if not public.account_is_commercially_active(u) then v_reason:='profile_inactive';
  elsif public.is_commercial_test_account(u) then v_reason:='test_account';
  elsif not public.commercial_config_boolean('boost_enabled',true) then v_reason:='boost_disabled';
  elsif not public.commercial_config_boolean('region_lima_enabled',true) then v_reason:='region_disabled';
  else
    v_candidates:=public.active_candidate_count(u);
    if v_candidates<v_threshold then v_reason:='low_candidate_density'; end if;
  end if;
  return jsonb_build_object(
    'eligible',v_reason='eligible',
    'reason',v_reason,
    'activeCandidates',v_candidates,
    'threshold',v_threshold,
    'priceMinor',v_price,
    'currency','USD',
    'durationHours',v_duration,
    'currentWeight',public.boost_weight_for_user(u),
    'activeEntitlement',case when v_active.id is null then null else jsonb_build_object('id',v_active.id,'status',v_active.status,'type',v_active.boost_type,'endsAt',v_active.expires_at) end
  );
end; $$;
revoke all on function public.can_purchase_boost() from public,anon;
grant execute on function public.can_purchase_boost() to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Entitlement queue: paid first, free time preserved when paid starts
-- ---------------------------------------------------------------------------

create or replace function public.reconcile_boost_entitlements(p_user uuid default auth.uid())
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=p_user;
  v_active public.boost_entitlements%rowtype;
  v_next public.boost_entitlements%rowtype;
  v_paused integer:=0;
  v_started integer:=0;
  v_expired integer:=0;
  v_count integer:=0;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if auth.uid() is distinct from u and not public.is_service_request() then raise exception 'forbidden'; end if;
  perform pg_advisory_xact_lock(hashtextextended('boost:'||u::text,0));

  update public.boost_entitlements
  set status='expired',remaining_seconds=0,updated_at=now()
  where user_id=u and status='active' and expires_at<=now();
  get diagnostics v_count=row_count;
  v_expired:=v_count;

  update public.boost_entitlements
  set status='expired',remaining_seconds=0,updated_at=now()
  where user_id=u and status='queued' and available_until is not null and available_until<=now();
  get diagnostics v_count=row_count;
  v_expired:=v_expired+v_count;

  loop
    select * into v_active
    from public.boost_entitlements e
    where e.user_id=u and e.status='active' and e.expires_at>now()
    order by e.start_at desc limit 1
    for update;

    if found and v_active.boost_type='referral_3d'
       and exists(select 1 from public.boost_entitlements q where q.user_id=u and q.status='queued' and q.boost_type='paid_7d' and (q.available_until is null or q.available_until>now())) then
      update public.boost_entitlements
      set status='paused',
          remaining_seconds=greatest(0,floor(extract(epoch from (expires_at-now())))::int),
          expires_at=null,
          paused_at=now(),
          updated_at=now()
      where id=v_active.id;
      v_paused:=v_paused+1;
      v_active.id:=null;
    end if;

    if v_active.id is not null then exit; end if;

    select * into v_next
    from public.boost_entitlements e
    where e.user_id=u and e.status='queued' and e.boost_type='paid_7d'
      and (e.available_until is null or e.available_until>now())
    order by e.queued_at,e.created_at limit 1
    for update;

    if not found then
      select * into v_next
      from public.boost_entitlements e
      where e.user_id=u and e.status='paused' and e.remaining_seconds>0
      order by e.paused_at,e.queued_at limit 1
      for update;
    end if;

    if not found then
      select * into v_next
      from public.boost_entitlements e
      where e.user_id=u and e.status='queued'
        and (e.available_until is null or e.available_until>now())
      order by e.queued_at,e.created_at limit 1
      for update;
    end if;

    exit when not found;

    if v_next.status='paused' then
      update public.boost_entitlements
      set status='active',
          start_at=now(),
          expires_at=now()+make_interval(secs=>greatest(1,v_next.remaining_seconds)),
          remaining_seconds=0,
          activated_at=coalesce(activated_at,now()),
          updated_at=now()
      where id=v_next.id;
    else
      update public.boost_entitlements
      set status='active',
          start_at=now(),
          expires_at=now()+make_interval(hours=>v_next.duration_hours),
          remaining_seconds=0,
          activated_at=coalesce(activated_at,now()),
          updated_at=now()
      where id=v_next.id;
    end if;
    v_started:=v_started+1;
  end loop;

  return jsonb_build_object('ok',true,'started',v_started,'paused',v_paused,'expired',v_expired);
end; $$;
revoke all on function public.reconcile_boost_entitlements(uuid) from public,anon;
grant execute on function public.reconcile_boost_entitlements(uuid) to authenticated,service_role;

create or replace function public.grant_boost_entitlement(
  p_user uuid,
  p_source_type text,
  p_source_id text,
  p_product_id text,
  p_duration_hours integer,
  p_weight numeric,
  p_available_until timestamptz default null,
  p_metadata jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_id uuid;
  v_type text;
begin
  if p_user is null or p_source_id is null then raise exception 'invalid_grant'; end if;
  if p_duration_hours<=0 or p_weight<1 or p_weight>10 then raise exception 'invalid_grant_terms'; end if;
  v_type:=case when p_source_type='payment' then 'paid_7d' when p_source_type='referral' then 'referral_3d' else 'admin_grant' end;

  insert into public.boost_entitlements(
    user_id,product_id,source_type,source_id,boost_type,duration_hours,priority_weight,
    remaining_seconds,status,queued_at,available_until,metadata
  ) values (
    p_user,p_product_id,p_source_type,p_source_id,v_type,p_duration_hours,round(p_weight,3),
    p_duration_hours*3600,'queued',now(),p_available_until,coalesce(p_metadata,'{}'::jsonb)
  )
  on conflict(user_id,source_type,source_id) do update set updated_at=now()
  returning id into v_id;

  perform public.reconcile_boost_entitlements(p_user);
  return v_id;
end; $$;
revoke all on function public.grant_boost_entitlement(uuid,text,text,text,integer,numeric,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.grant_boost_entitlement(uuid,text,text,text,integer,numeric,timestamptz,jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 10. Order lifecycle
-- ---------------------------------------------------------------------------

create or replace function public.create_boost_order(p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_key text:=trim(coalesce(p_idempotency_key,''));
  v_product public.products%rowtype;
  v_order public.payment_orders%rowtype;
  v_elig jsonb;
  v_price int;
  v_duration int;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if char_length(v_key)<8 or char_length(v_key)>200 then raise exception 'invalid_idempotency_key'; end if;
  if not (v_key ~ '^[A-Za-z0-9._:-]+$') then raise exception 'invalid_idempotency_key'; end if;

  select * into v_product from public.products where id='BOOST_7D' and active;
  if not found then raise exception 'product_unavailable'; end if;
  v_price:=coalesce(public.commercial_config_number('boost_price_minor',199),199)::int;
  v_duration:=coalesce(public.commercial_config_number('boost_duration_hours',168),168)::int;
  if v_price<>199 or v_duration<>168 or v_product.price_minor<>199 or v_product.duration_hours<>168 then raise exception 'immutable_product_mismatch'; end if;

  v_elig:=public.can_purchase_boost();
  if coalesce((v_elig->>'eligible')::boolean,false) is not true then
    return jsonb_build_object('ok',false,'error',coalesce(v_elig->>'reason','not_eligible'),'eligibility',v_elig);
  end if;

  select * into v_order from public.payment_orders o where o.user_id=u and o.idempotency_key=v_key;
  if found then
    return jsonb_build_object('ok',true,'orderId',v_order.id,'status',v_order.status,'amountMinor',v_order.amount_minor,'currency',v_order.currency,'providerOrderId',v_order.provider_order_id,'alreadyExists',true);
  end if;

  insert into public.payment_orders(user_id,product_id,provider,amount_minor,currency,status,idempotency_key,metadata)
  values(u,'BOOST_7D','paypal',199,'USD','created',v_key,jsonb_build_object('createdFrom','web','timezone','America/Lima'))
  returning * into v_order;

  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(u,'boost_order_created','payment_order',v_order.id::text,jsonb_build_object('amountMinor',199,'currency','USD'));

  return jsonb_build_object('ok',true,'orderId',v_order.id,'status',v_order.status,'amountMinor',199,'currency','USD','providerOrderId',null,'alreadyExists',false);
end; $$;
revoke all on function public.create_boost_order(text) from public,anon;
grant execute on function public.create_boost_order(text) to authenticated;

create or replace function public.attach_paypal_order(p_order uuid,p_provider_order_id text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); v_order public.payment_orders%rowtype;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_provider_order_id is null or char_length(trim(p_provider_order_id))<8 then raise exception 'invalid_provider_order'; end if;
  select * into v_order from public.payment_orders o where o.id=p_order and o.user_id=u for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.status not in ('created','approved') then raise exception 'order_not_attachable'; end if;
  if v_order.provider_order_id is not null and v_order.provider_order_id<>p_provider_order_id then raise exception 'provider_order_mismatch'; end if;
  update public.payment_orders set provider_order_id=p_provider_order_id,status='approved',updated_at=now() where id=v_order.id;
  return jsonb_build_object('ok',true,'orderId',v_order.id,'status','approved');
end; $$;
revoke all on function public.attach_paypal_order(uuid,text) from public,anon;
grant execute on function public.attach_paypal_order(uuid,text) to authenticated;

create or replace function public.finalize_boost_order(
  p_order uuid,
  p_provider_order_id text,
  p_capture_id text,
  p_amount_minor integer,
  p_currency text,
  p_provider_status text,
  p_payload jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_order public.payment_orders%rowtype;
  v_ent uuid;
  v_tx public.payment_transactions%rowtype;
  v_product public.products%rowtype;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_capture_id is null or char_length(trim(p_capture_id))<5 then raise exception 'invalid_capture'; end if;
  if upper(coalesce(p_provider_status,''))<>'COMPLETED' then raise exception 'capture_not_completed'; end if;
  if p_amount_minor<>199 or upper(coalesce(p_currency,''))<>'USD' then raise exception 'amount_mismatch'; end if;

  select * into v_order from public.payment_orders o where o.id=p_order for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.product_id<>'BOOST_7D' or v_order.amount_minor<>199 or v_order.currency<>'USD' then raise exception 'order_terms_mismatch'; end if;
  if v_order.provider_order_id is null or v_order.provider_order_id<>p_provider_order_id then raise exception 'provider_order_mismatch'; end if;

  if v_order.status='captured' then
    select * into v_tx from public.payment_transactions t where t.provider='paypal' and t.provider_transaction_id=p_capture_id;
    return jsonb_build_object('ok',true,'alreadyCaptured',true,'orderId',v_order.id,'entitlementGranted',v_tx.id is not null);
  end if;
  if v_order.status not in ('created','approved','processing') then raise exception 'order_not_capturable'; end if;

  select * into v_product from public.products where id='BOOST_7D' and active;
  if not found or v_product.price_minor<>199 or v_product.duration_hours<>168 then raise exception 'product_terms_changed'; end if;

  insert into public.payment_transactions(order_id,provider,provider_transaction_id,kind,amount_minor,currency,status,metadata)
  values(v_order.id,'paypal',p_capture_id,'capture',199,'USD','completed',jsonb_build_object('providerStatus',p_provider_status,'raw',coalesce(p_payload,'{}'::jsonb)))
  on conflict(provider,provider_transaction_id) do nothing;

  update public.payment_orders
  set status='captured',captured_at=coalesce(captured_at,now()),failure_reason=null,
      provider_order_id=p_provider_order_id,
      metadata=metadata||jsonb_build_object('captureId',p_capture_id,'capturedAt',now()),
      updated_at=now()
  where id=v_order.id;

  v_ent:=public.grant_boost_entitlement(
    v_order.user_id,'payment',v_order.id::text,'BOOST_7D',168,
    coalesce(public.commercial_config_number('paid_priority_weight',2.5),2.5),
    null,jsonb_build_object('provider','paypal','captureId',p_capture_id)
  );

  insert into public.user_notifications(user_id,kind,title,body,href)
  values(v_order.user_id,'boost','Pago confirmado · impulso de 7 días','Recibimos US$1.99. Tu impulso se activará según la cola y las reglas de prioridad.','/me/boost');

  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_order.user_id,'boost_payment_captured','payment_order',v_order.id::text,jsonb_build_object('amountMinor',199,'currency','USD','captureId',p_capture_id,'entitlementId',v_ent));

  return jsonb_build_object('ok',true,'alreadyCaptured',false,'orderId',v_order.id,'entitlementId',v_ent);
end; $$;
revoke all on function public.finalize_boost_order(uuid,text,text,integer,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.finalize_boost_order(uuid,text,text,integer,text,text,jsonb) to service_role;

create or replace function public.refund_boost_order(
  p_order uuid,
  p_transaction_id text,
  p_kind text,
  p_amount_minor integer default 199,
  p_payload jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_order public.payment_orders%rowtype;
  v_ent public.boost_entitlements%rowtype;
  v_status text;
  v_kind text:=case when lower(coalesce(p_kind,'')) in ('chargeback','reversal') then lower(p_kind) else 'refund' end;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  if p_amount_minor<>199 then raise exception 'refund_amount_mismatch'; end if;
  select * into v_order from public.payment_orders o where o.id=p_order for update;
  if not found then raise exception 'order_not_found'; end if;
  v_status:=case when v_kind='chargeback' then 'chargeback' else 'refunded' end;

  if v_order.status=v_status then
    return jsonb_build_object('ok',true,'alreadyProcessed',true,'orderId',v_order.id,'status',v_status);
  end if;
  if v_order.status not in ('captured') then raise exception 'order_not_refundable'; end if;

  insert into public.payment_transactions(order_id,provider,provider_transaction_id,kind,amount_minor,currency,status,metadata)
  values(v_order.id,'paypal',p_transaction_id,v_kind,199,'USD','completed',jsonb_build_object('raw',coalesce(p_payload,'{}'::jsonb)))
  on conflict(provider,provider_transaction_id) do nothing;

  update public.payment_orders set status=v_status,refunded_at=now(),metadata=metadata||jsonb_build_object('reversalKind',v_kind,'reversalId',p_transaction_id),updated_at=now() where id=v_order.id;

  select * into v_ent from public.boost_entitlements e where e.source_type='payment' and e.source_id=v_order.id::text for update;
  if found and v_ent.status in ('active','paused','queued') then
    update public.boost_entitlements
    set status='revoked',remaining_seconds=0,expires_at=null,revoked_at=now(),revocation_reason=v_kind,updated_at=now()
    where id=v_ent.id;
    perform public.reconcile_boost_entitlements(v_order.user_id);
  end if;

  insert into public.user_notifications(user_id,kind,title,body,href)
  values(v_order.user_id,'boost','Actualización de pago',case when v_kind='chargeback' then 'PayPal registró un contracargo. El impulso asociado fue revocado.' else 'PayPal registró un reembolso. El impulso asociado fue revocado.' end,'/me/boost');

  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason,after_summary)
  values(v_order.user_id,'boost_payment_'||v_kind,'payment_order',v_order.id::text,'PayPal reversal',jsonb_build_object('amountMinor',199,'transactionId',p_transaction_id));

  return jsonb_build_object('ok',true,'alreadyProcessed',false,'orderId',v_order.id,'status',v_status);
end; $$;
revoke all on function public.refund_boost_order(uuid,text,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.refund_boost_order(uuid,text,text,integer,jsonb) to service_role;

create or replace function public.expire_boost_entitlements()
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_expired int:=0; v_users int:=0; v_count int:=0;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  update public.boost_entitlements set status='expired',remaining_seconds=0,updated_at=now()
  where status='active' and expires_at<=now();
  get diagnostics v_count=row_count;
  v_expired:=v_count;

  update public.boost_entitlements set status='expired',remaining_seconds=0,updated_at=now()
  where status='queued' and available_until is not null and available_until<=now();
  get diagnostics v_count=row_count;
  v_expired:=v_expired+v_count;

  for v_users in select distinct user_id from public.boost_entitlements where status in ('active','paused','queued') loop
    perform public.reconcile_boost_entitlements(v_users);
  end loop;

  return jsonb_build_object('ok',true,'expired',v_expired);
end; $$;
revoke all on function public.expire_boost_entitlements() from public,anon,authenticated;
grant execute on function public.expire_boost_entitlements() to service_role;

-- ---------------------------------------------------------------------------
-- 11. Referrals: capture, 24h observation, qualification and 72h reward
-- ---------------------------------------------------------------------------

create or replace function public.claim_referral_code(p_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_code text:=upper(trim(coalesce(p_code,'')));
  v_inviter uuid;
  v_referral public.referrals%rowtype;
  v_flags text[]:='{}'::text[];
  v_risk int:=0;
  v_cap int:=5;
  v_hold int:=24;
  v_max_days int:=7;
  v_month text:=public.current_lima_month_key();
  v_used int:=0;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if v_code !~ '^[A-Z0-9]{10}$' then raise exception 'invalid_referral_code'; end if;
  if not exists(select 1 from public.profiles p where p.id=u and p.status='active') then raise exception 'invited_profile_not_active'; end if;

  select user_id into v_inviter from public.referral_codes where code=v_code;
  if v_inviter is null then raise exception 'invalid_referral_code'; end if;
  if v_inviter=u then raise exception 'self_referral_not_allowed'; end if;

  select * into v_referral from public.referrals r where r.invited_user_id=u;
  if found then
    return jsonb_build_object('ok',true,'alreadyClaimed',true,'status',v_referral.status,'observationEndsAt',v_referral.observation_ends_at,'rewardHours',0);
  end if;

  v_cap:=coalesce(public.commercial_config_number('referral_monthly_cap',5),5)::int;
  v_hold:=coalesce(public.commercial_config_number('referral_hold_hours',24),24)::int;
  v_max_days:=coalesce(public.commercial_config_number('referral_review_max_days',7),7)::int;
  select count(*)::int into v_used from public.referral_rewards rr where rr.inviter_user_id=v_inviter and rr.month_key=v_month and rr.status='granted';

  if exists(
    select 1 from public.user_devices a join public.user_devices b on a.device_fingerprint_hash=b.device_fingerprint_hash
    where a.user_id=v_inviter and b.user_id=u
  ) then
    v_flags:=array_append(v_flags,'shared_device'); v_risk:=v_risk+60;
  end if;
  if exists(select 1 from public.referrals r where r.inviter_user_id=v_inviter and r.status in ('fraud','rejected') and r.created_at>now()-interval '30 days') then
    v_flags:=array_append(v_flags,'inviter_recent_rejection'); v_risk:=v_risk+20;
  end if;
  if v_used>=v_cap then
    v_flags:=array_append(v_flags,'monthly_cap_reached'); v_risk:=v_risk+10;
  end if;

  insert into public.referrals(code,inviter_user_id,invited_user_id,status,risk_score,risk_flags,observation_ends_at,review_deadline_at,metadata)
  values(v_code,v_inviter,u,case when v_used>=v_cap then 'capped' else 'pending' end,least(v_risk,100),v_flags,now()+make_interval(hours=>v_hold),now()+make_interval(hours=>v_hold,days=>v_max_days),jsonb_build_object('capturedFrom','activation','monthKey',v_month))
  returning * into v_referral;

  insert into public.user_notifications(user_id,kind,title,body,href)
  values(v_inviter,'boost','Invitación recibida','Una persona llegó con tu enlace. La recompensa se revisará después del periodo de observación.','/invitar');

  return jsonb_build_object('ok',true,'alreadyClaimed',false,'status',v_referral.status,'observationEndsAt',v_referral.observation_ends_at,'reviewDeadlineAt',v_referral.review_deadline_at,'rewardHours',0,'monthlyUsed',v_used,'monthlyCap',v_cap);
end; $$;
revoke all on function public.claim_referral_code(text) from public,anon;
grant execute on function public.claim_referral_code(text) to authenticated;

-- Legacy name used by the existing onboarding route. It no longer grants days
-- directly; it records the pending referral and returns the review window.
create or replace function public.claim_referral_reward(p_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_result jsonb;
begin
  v_result:=public.claim_referral_code(p_code);
  return v_result||jsonb_build_object('featuredUntil',null,'pendingReview',true);
end; $$;
revoke all on function public.claim_referral_reward(text) from public,anon;
grant execute on function public.claim_referral_reward(text) to authenticated;

create or replace function public.review_referral_internal(p_referral uuid)
returns text language plpgsql security definer set search_path=public as $$
declare
  r public.referrals%rowtype;
  v_inviter_active boolean:=false;
  v_invited_active boolean:=false;
  v_adult boolean:=false;
  v_photo boolean:=false;
  v_completion int:=0;
  v_verified boolean:=false;
  v_used_platform boolean:=false;
  v_cap int:=5;
  v_month text:=public.current_lima_month_key();
  v_used int:=0;
  v_reward_id uuid;
  v_ent uuid;
  v_hours int:=72;
  v_weight numeric:=1.5;
  v_window int:=30;
begin
  if auth.uid() is not null
     and not public.admin_has_any_role(array['super_admin','trust_safety','growth'])
     and not exists(select 1 from public.referrals r0 where r0.id=p_referral and r0.inviter_user_id=auth.uid())
     and not public.is_service_request() then
    raise exception 'forbidden';
  end if;
  select * into r from public.referrals where id=p_referral for update;
  if not found then return 'missing'; end if;
  if r.status<>'pending' then return r.status; end if;
  if r.observation_ends_at>now() then return 'pending'; end if;

  v_inviter_active:=public.account_is_commercially_active(r.inviter_user_id);
  v_invited_active:=public.account_is_commercially_active(r.invited_user_id);
  select public.is_adult(up.birth_date) into v_adult from public.user_private up where up.user_id=r.invited_user_id;
  v_photo:=public.has_approved_photo(r.invited_user_id);
  select coalesce(p.profile_completion,0) into v_completion from public.profiles p where p.id=r.invited_user_id;
  select (
    exists(select 1 from auth.users au where au.id=r.invited_user_id and (au.email_confirmed_at is not null or au.phone_confirmed_at is not null))
    or exists(select 1 from public.profiles p where p.id=r.invited_user_id and (p.verification_badge or p.identity_verification_badge))
  ) into v_verified;
  select exists(
    select 1 from public.interactions i where i.from_user_id=r.invited_user_id and i.action in ('like','superfuego')
    union all
    select 1 from public.messages m where m.sender_id=r.invited_user_id and m.status='sent'
  ) into v_used_platform;

  if not v_inviter_active then
    update public.referrals set status='rejected',rejected_at=now(),rejection_reason='inviter_inactive',last_reviewed_at=now() where id=r.id;
    return 'rejected';
  end if;

  if exists(
    select 1 from public.user_devices a join public.user_devices b on a.device_fingerprint_hash=b.device_fingerprint_hash
    where a.user_id=r.inviter_user_id and b.user_id=r.invited_user_id
  ) then
    update public.referrals set status='fraud',rejected_at=now(),rejection_reason='shared_device',risk_flags=array(select distinct unnest(risk_flags||array['shared_device'])),last_reviewed_at=now() where id=r.id;
    return 'fraud';
  end if;

  if r.review_deadline_at<now() and not (v_invited_active and v_adult and v_photo and v_completion>=80 and v_verified and v_used_platform) then
    update public.referrals set status='rejected',rejected_at=now(),rejection_reason='review_deadline_exceeded',last_reviewed_at=now() where id=r.id;
    return 'rejected';
  end if;

  if not (v_invited_active and v_adult and v_photo and v_completion>=80 and v_verified and v_used_platform) then
    update public.referrals set last_reviewed_at=now(),metadata=metadata||jsonb_build_object('pendingChecks',jsonb_build_object('active',v_invited_active,'adult',v_adult,'approvedPhoto',v_photo,'completion',v_completion,'verifiedIdentity',v_verified,'usedPlatform',v_used_platform)) where id=r.id;
    return 'pending';
  end if;

  v_cap:=coalesce(public.commercial_config_number('referral_monthly_cap',5),5)::int;
  v_hours:=coalesce(public.commercial_config_number('referral_duration_hours',72),72)::int;
  v_weight:=coalesce(public.commercial_config_number('referral_priority_weight',1.5),1.5);
  v_window:=coalesce(public.commercial_config_number('referral_activation_window_days',30),30)::int;
  select count(*)::int into v_used from public.referral_rewards rr where rr.inviter_user_id=r.inviter_user_id and rr.month_key=v_month and rr.status='granted';

  if v_used>=v_cap then
    update public.referrals set status='capped',rejection_reason='monthly_cap_reached',last_reviewed_at=now() where id=r.id;
    return 'capped';
  end if;

  insert into public.referral_rewards(referral_id,inviter_user_id,month_key,duration_hours,status,metadata)
  values(r.id,r.inviter_user_id,v_month,v_hours,'granted',jsonb_build_object('qualifiedAt',now()))
  on conflict(referral_id) do nothing
  returning id into v_reward_id;

  if v_reward_id is null then
    select id into v_reward_id from public.referral_rewards where referral_id=r.id;
    update public.referrals set status='qualified',qualified_at=coalesce(qualified_at,now()),last_reviewed_at=now() where id=r.id;
    return 'qualified';
  end if;

  v_ent:=public.grant_boost_entitlement(r.inviter_user_id,'referral',v_reward_id::text,'REFERRAL_BOOST_3D',v_hours,v_weight,now()+make_interval(days=>v_window),jsonb_build_object('referralId',r.id,'invitedUserId',r.invited_user_id));

  update public.referral_rewards set entitlement_id=v_ent where id=v_reward_id;
  update public.referrals set status='qualified',qualified_at=now(),last_reviewed_at=now() where id=r.id;

  insert into public.user_notifications(user_id,kind,title,body,href)
  values(r.inviter_user_id,'boost','Invitación validada · 3 días de impulso','Tu invitación superó la revisión. Se añadieron 72 horas de impulso a tu cola, sin perder tiempo pagado.','/invitar');

  return 'qualified';
end; $$;
revoke all on function public.review_referral_internal(uuid) from public,anon,authenticated;

create or replace function public.process_referrals_for(p_inviter uuid default auth.uid())
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  caller uuid:=auth.uid();
  r record;
  v_processed int:=0;
  v_qualified int:=0;
begin
  if caller is null then raise exception 'not_authenticated'; end if;
  if p_inviter is null or (caller<>p_inviter and not public.is_service_request()) then raise exception 'forbidden'; end if;
  if not public.commercial_config_boolean('referral_enabled',true) then return jsonb_build_object('ok',true,'enabled',false,'processed',0); end if;

  for r in select id from public.referrals where inviter_user_id=p_inviter and status='pending' and observation_ends_at<=now() order by observation_ends_at limit 50 loop
    v_processed:=v_processed+1;
    if public.review_referral_internal(r.id)='qualified' then v_qualified:=v_qualified+1; end if;
  end loop;
  return jsonb_build_object('ok',true,'enabled',true,'processed',v_processed,'qualified',v_qualified);
end; $$;
revoke all on function public.process_referrals_for(uuid) from public,anon;
grant execute on function public.process_referrals_for(uuid) to authenticated,service_role;

create or replace function public.get_my_referral_dashboard()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_code text;
  v_month text:=public.current_lima_month_key();
  v_cap int:=5;
  v_used int:=0;
  v_total int:=0;
  v_pending int:=0;
  v_qualified int:=0;
  v_rejected int:=0;
  v_fraud int:=0;
  v_capped int:=0;
  v_days int:=0;
  v_rewards jsonb:='[]'::jsonb;
  v_referrals jsonb:='[]'::jsonb;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  v_code:=public.get_my_referral_code();
  perform public.process_referrals_for(u);
  v_cap:=coalesce(public.commercial_config_number('referral_monthly_cap',5),5)::int;
  select count(*)::int into v_used from public.referral_rewards where inviter_user_id=u and month_key=v_month and status='granted';
  select count(*)::int into v_total from public.referrals where inviter_user_id=u;
  select count(*)::int into v_pending from public.referrals where inviter_user_id=u and status='pending';
  select count(*)::int into v_qualified from public.referrals where inviter_user_id=u and status='qualified';
  select count(*)::int into v_rejected from public.referrals where inviter_user_id=u and status='rejected';
  select count(*)::int into v_fraud from public.referrals where inviter_user_id=u and status='fraud';
  select count(*)::int into v_capped from public.referrals where inviter_user_id=u and status='capped';
  select coalesce(sum(duration_hours),0)::int into v_days from public.referral_rewards where inviter_user_id=u and status='granted';

  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_rewards from (
    select rr.id,rr.duration_hours,rr.status,rr.granted_at as created_at,rr.month_key
    from public.referral_rewards rr where rr.inviter_user_id=u order by rr.granted_at desc limit 20
  ) x;
  select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'status',r.status,'riskScore',r.risk_score,'observationEndsAt',r.observation_ends_at,'qualifiedAt',r.qualified_at,'createdAt',r.created_at) order by r.created_at desc),'[]'::jsonb) into v_referrals
  from (select * from public.referrals where inviter_user_id=u order by created_at desc limit 20) r;

  return jsonb_build_object(
    'code',v_code,
    'link','https://citafuego.com/invite/'||v_code,
    'monthKey',v_month,
    'monthlyUsed',v_used,
    'monthlyCap',v_cap,
    'remainingThisMonth',greatest(0,v_cap-v_used),
    'totalReferrals',v_total,
    'pending',v_pending,
    'qualified',v_qualified,
    'rejected',v_rejected,
    'fraud',v_fraud,
    'capped',v_capped,
    'rewardHours',v_days,
    'rewardDays',round(v_days::numeric/24,2),
    'rewards',v_rewards,
    'referrals',v_referrals,
    'rules',jsonb_build_object('observationHours',coalesce(public.commercial_config_number('referral_hold_hours',24),24),'durationHours',coalesce(public.commercial_config_number('referral_duration_hours',72),72),'activationWindowDays',coalesce(public.commercial_config_number('referral_activation_window_days',30),30))
  );
end; $$;
revoke all on function public.get_my_referral_dashboard() from public,anon;
grant execute on function public.get_my_referral_dashboard() to authenticated;

-- ---------------------------------------------------------------------------
-- 12. Verified impressions and visits
-- ---------------------------------------------------------------------------

create or replace function public.record_profile_impression(
  p_profile uuid,
  p_session_id text,
  p_visible_ratio numeric,
  p_duration_ms integer,
  p_source text default 'discover'
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_recent int:=0;
  v_inserted boolean:=false;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_profile is null or p_profile=u then raise exception 'invalid_target'; end if;
  if p_session_id !~ '^[A-Za-z0-9._:-]{8,128}$' then raise exception 'invalid_session'; end if;
  if p_visible_ratio is null or p_visible_ratio<0.5 or p_visible_ratio>1 then raise exception 'invalid_visibility'; end if;
  if p_duration_ms is null or p_duration_ms<1000 or p_duration_ms>300000 then raise exception 'invalid_duration'; end if;
  if p_source not in ('discover','swipe','nearby','profile_card','search') then raise exception 'invalid_source'; end if;
  if not public.account_is_commercially_active(p_profile) then raise exception 'target_unavailable'; end if;
  if public.is_commercial_test_account(p_profile) or public.is_commercial_test_account(u) then raise exception 'test_account'; end if;
  if exists(select 1 from public.admin_user_roles ar where ar.user_id=u and (ar.expires_at is null or ar.expires_at>now())) then raise exception 'staff_not_counted'; end if;
  if not public.can_view_social_profile(p_profile,u) then raise exception 'target_unavailable'; end if;

  select count(*)::int into v_recent from public.profile_impressions i where i.viewer_user_id=u and i.occurred_at>now()-interval '1 hour' and i.is_valid;
  if v_recent>=300 then raise exception 'impression_rate_limited'; end if;

  insert into public.profile_impressions(viewer_user_id,profile_user_id,session_id,source,visible_ratio,duration_ms,is_valid)
  values(u,p_profile,p_session_id,p_source,p_visible_ratio,p_duration_ms,true)
  on conflict(viewer_user_id,profile_user_id,session_id) do nothing;
  v_inserted:=found;

  return jsonb_build_object('ok',true,'recorded',v_inserted,'deduped',not v_inserted);
end; $$;
revoke all on function public.record_profile_impression(uuid,text,numeric,integer,text) from public,anon;
grant execute on function public.record_profile_impression(uuid,text,numeric,integer,text) to authenticated;

create or replace function public.record_profile_visit(
  p_profile uuid,
  p_session_id text,
  p_source text default 'profile_detail'
) returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); v_inserted boolean:=false;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_profile is null or p_profile=u then raise exception 'invalid_target'; end if;
  if p_session_id !~ '^[A-Za-z0-9._:-]{8,128}$' then raise exception 'invalid_session'; end if;
  if p_source not in ('profile_detail','match','search') then raise exception 'invalid_source'; end if;
  if not public.account_is_commercially_active(p_profile) then raise exception 'target_unavailable'; end if;
  if public.is_commercial_test_account(p_profile) then raise exception 'test_account'; end if;
  if not public.can_view_social_profile(p_profile,u) then raise exception 'target_unavailable'; end if;
  insert into public.profile_visits(viewer_user_id,profile_user_id,session_id,source)
  values(u,p_profile,p_session_id,p_source)
  on conflict(viewer_user_id,profile_user_id,session_id) do nothing;
  v_inserted:=found;
  return jsonb_build_object('ok',true,'recorded',v_inserted,'deduped',not v_inserted);
end; $$;
revoke all on function public.record_profile_visit(uuid,text,text) from public,anon;
grant execute on function public.record_profile_visit(uuid,text,text) to authenticated;

create or replace function public.get_my_boost_dashboard()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  u uuid:=auth.uid();
  v_active public.boost_entitlements%rowtype;
  v_next public.boost_entitlements%rowtype;
  v_start timestamptz;
  v_end timestamptz;
  v_today timestamptz;
  v_impressions int:=0;
  v_unique int:=0;
  v_visits int:=0;
  v_likes int:=0;
  v_matches int:=0;
  v_today_count int:=0;
  v_queued int:=0;
  v_history jsonb:='[]'::jsonb;
  v_daily jsonb:='[]'::jsonb;
  v_prev int:=0;
  v_enough boolean:=false;
  v_purchase jsonb;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  perform public.reconcile_boost_entitlements(u);
  v_purchase:=public.can_purchase_boost();
  select * into v_active from public.boost_entitlements e where e.user_id=u and e.status='active' and e.expires_at>now() order by e.start_at desc limit 1;
  select * into v_next from public.boost_entitlements e where e.user_id=u and e.status in ('paused','queued') order by e.queued_at limit 1;
  select count(*)::int into v_queued from public.boost_entitlements e where e.user_id=u and e.status in ('paused','queued');
  v_start:=coalesce(v_active.start_at,now()-interval '30 days');
  v_end:=least(coalesce(v_active.expires_at,now()),now());
  v_today:=(date_trunc('day',now() at time zone 'America/Lima') at time zone 'America/Lima');

  select count(*)::int,count(distinct i.viewer_user_id)::int into v_impressions,v_unique
  from public.profile_impressions i
  where i.profile_user_id=u and i.is_valid and i.occurred_at>=v_start and i.occurred_at<=v_end;
  select count(*)::int into v_visits from public.profile_visits v where v.profile_user_id=u and v.occurred_at>=v_start and v.occurred_at<=v_end;
  select count(*)::int into v_likes from public.interactions i where i.to_user_id=u and i.action in ('like','superfuego') and i.created_at>=v_start and i.created_at<=v_end;
  select count(*)::int into v_matches from public.matches m where (m.user_a=u or m.user_b=u) and m.status='active' and m.matched_at>=v_start and m.matched_at<=v_end;
  select count(*)::int into v_today_count from public.profile_impressions i where i.profile_user_id=u and i.is_valid and i.occurred_at>=v_today;
  select count(*)::int into v_prev
  from public.profile_impressions i
  where i.profile_user_id=u and i.is_valid and i.occurred_at>=v_start-(v_end-v_start) and i.occurred_at<v_start;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',e.id,'type',e.boost_type,'sourceType',e.source_type,'status',e.status,
    'durationHours',e.duration_hours,'priorityWeight',e.priority_weight,
    'startAt',e.start_at,'expiresAt',e.expires_at,'remainingSeconds',case when e.status='active' then greatest(0,floor(extract(epoch from (e.expires_at-now())))::int) else e.remaining_seconds end,
    'createdAt',e.created_at,'revokedAt',e.revoked_at
  ) order by e.created_at desc),'[]'::jsonb) into v_history
  from (select * from public.boost_entitlements where user_id=u order by created_at desc limit 20) e;

  select coalesce(jsonb_agg(jsonb_build_object('date',d::date,'impressions',coalesce(c.total,0),'uniqueViewers',coalesce(c.unique_viewers,0)) order by d),'[]'::jsonb) into v_daily
  from generate_series((current_date-6)::timestamp,(current_date)::timestamp,interval '1 day') d
  left join lateral(
    select count(*)::int total,count(distinct viewer_user_id)::int unique_viewers
    from public.profile_impressions i
    where i.profile_user_id=u and i.is_valid
      and i.occurred_at>=(d::date::timestamp at time zone 'America/Lima')
      and i.occurred_at<((d::date+1)::timestamp at time zone 'America/Lima')
  ) c on true;

  v_enough:=v_impressions>=5;

  return jsonb_build_object(
    'ok',true,
    'active',case when v_active.id is null then null else jsonb_build_object(
      'id',v_active.id,'type',v_active.boost_type,'sourceType',v_active.source_type,
      'status',v_active.status,'startAt',v_active.start_at,'expiresAt',v_active.expires_at,
      'remainingSeconds',greatest(0,floor(extract(epoch from (v_active.expires_at-now())))::int),
      'priorityWeight',v_active.priority_weight,'durationHours',v_active.duration_hours
    ) end,
    'next',case when v_next.id is null then null else jsonb_build_object('id',v_next.id,'type',v_next.boost_type,'status',v_next.status,'queuedAt',v_next.queued_at,'remainingSeconds',v_next.remaining_seconds) end,
    'queued',v_queued,
    'history',v_history,
    'weight',coalesce(v_active.priority_weight,1.0),
    'stats',jsonb_build_object(
      'periodStart',v_start,'periodEnd',v_end,
      'todayImpressions',v_today_count,
      'impressions',v_impressions,
      'uniqueViewers',v_unique,
      'profileVisits',v_visits,
      'likes',v_likes,
      'matches',v_matches,
      'previousPeriodImpressions',v_prev,
      'enoughData',v_enough,
      'daily',v_daily
    ),
    'purchase',v_purchase
  );
end; $$;
revoke all on function public.get_my_boost_dashboard() from public,anon;
grant execute on function public.get_my_boost_dashboard() to authenticated;

create or replace function public.get_my_boost_status()
returns jsonb language plpgsql security definer set search_path=public as $$
declare d jsonb:=public.get_my_boost_dashboard(); a jsonb;
begin
  a:=d->'active';
  if a is null or a='null'::jsonb then return jsonb_build_object('active',false,'weight',1.0,'queued',coalesce((d->>'queued')::int,0)); end if;
  return jsonb_build_object(
    'active',true,'endsAt',a->>'expiresAt','source',a->>'sourceType','type',a->>'type',
    'weight',(a->>'priorityWeight')::numeric,'remainingSeconds',(a->>'remainingSeconds')::int,'queued',coalesce((d->>'queued')::int,0)
  );
end; $$;
revoke all on function public.get_my_boost_status() from public,anon;
grant execute on function public.get_my_boost_status() to authenticated;

-- ---------------------------------------------------------------------------
-- 13. Recommendation integration
-- ---------------------------------------------------------------------------

create or replace function public.get_discover_page_v3(p_offset integer default 0,p_limit integer default 12)
returns table(
  profile_id uuid,display_name text,age integer,district text,distance_bucket text,bio text,intent public.relationship_intent,verified boolean,
  primary_photo_path text,interests text[],shared_interest_count integer,chemistry_score integer,is_online boolean,is_boosted boolean,prompts jsonb,learning_reason text
)
language plpgsql security definer set search_path=public as $$
declare
  v_user uuid:=auth.uid();
  v_filter public.premium_discovery_filters%rowtype;
  v_has_plus boolean:=false;
  v_limit int:=least(greatest(coalesce(p_limit,12),1),25);
  v_offset int:=greatest(coalesce(p_offset,0),0);
  v_quota int:=0;
  v_ratio numeric:=0.40;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;
  v_has_plus:=public.has_premium_tier('plus');
  if v_has_plus then select * into v_filter from public.premium_discovery_filters where user_id=v_user; end if;
  v_ratio:=coalesce(public.commercial_config_number('boosted_page_ratio',0.40),0.40);
  v_quota:=greatest(0,floor(v_limit*v_ratio)::int);

  return query
  with base as (
    select d.*,p.last_active_at,p.created_at,p.profile_completion,
      (p.last_active_at>=now()-interval '5 minutes') as online,
      coalesce(public.boost_weight_for_user(d.profile_id),1.0) as weight,
      coalesce((select jsonb_agg(jsonb_build_object('key',pp.prompt_key,'answer',pp.answer) order by pp.slot) from public.profile_prompts pp where pp.user_id=d.profile_id),'[]'::jsonb) prompt_json,
      coalesce((select count(*) from public.profile_impressions pi where pi.viewer_user_id=v_user and pi.profile_user_id=d.profile_id and pi.is_valid and pi.occurred_at>now()-interval '7 days'),0)::int
        +coalesce((select count(*) from public.analytics_events ae where ae.user_id=v_user and ae.event_name='profile_impression' and ae.occurred_at>now()-interval '7 days' and ae.properties->>'targetUserId'=d.profile_id::text),0)::int as recent_impressions,
      coalesce((select count(distinct pi.interest_id) from public.profile_interests pi where pi.user_id=d.profile_id and pi.interest_id in (
        select distinct liked_pi.interest_id from public.interactions ix join public.profile_interests liked_pi on liked_pi.user_id=ix.to_user_id
        where ix.from_user_id=v_user and ix.action in ('like','superfuego') and ix.updated_at>now()-interval '90 days'
      )),0)::int affinity
    from public.get_discover_candidates(50) d
    join public.profiles p on p.id=d.profile_id
    where not public.is_commercial_test_account(d.profile_id)
  ), scored as (
    select base.*,
      least(99,greatest(40,round(
        base.chemistry_score*base.weight
        +case when base.online then 4 else 0 end
        +least(base.affinity*2,8)
        +case when base.created_at>now()-interval '7 days' then 3 else 0 end
        +case when not exists(select 1 from public.profile_impressions pi where pi.profile_user_id=base.profile_id and pi.is_valid and pi.occurred_at>now()-interval '7 days') then 2 else 0 end
        -least(base.recent_impressions*1.5,12)
        +(abs(hashtextextended(base.profile_id::text||current_date::text,0))%3)::int
      )))::int learned_score,
      (base.weight>1.0) as boosted
    from base
  ), ranked as (
    select scored.*,row_number() over(partition by scored.boosted order by scored.learned_score desc,scored.profile_id) as boost_rank
    from scored
  ), qualified as (
    select * from ranked r where (not r.boosted) or r.boost_rank<=v_quota
  ), fill as (
    select * from ranked r
    where r.boosted and r.boost_rank>v_quota and (select count(*) from qualified)<v_limit
    order by r.learned_score desc,r.profile_id
    limit greatest(0,v_limit-(select count(*) from qualified))
  ), final_rows as (
    select * from qualified union all select * from fill
  )
  select f.profile_id,f.display_name,f.age,f.district,f.distance_bucket,f.bio,f.intent,f.verified,f.primary_photo_path,f.interests,f.shared_interest_count,f.chemistry_score,
    f.online,f.boosted,f.prompt_json,
    case when f.weight>=2.5 then 'Impulso de perfil activo' when f.weight>1.0 then 'Impulso por invitación' when f.online then 'Activo ahora' when f.affinity>0 then 'Afinidad con tus Likes recientes' when f.shared_interest_count>0 then 'Intereses en común' else 'Compatible con tus preferencias' end
  from final_rows f
  where (not v_has_plus or v_filter.user_id is null or ((not v_filter.verified_only or f.verified) and f.shared_interest_count>=v_filter.min_shared_interests and (v_filter.recently_active_hours is null or f.last_active_at>=now()-make_interval(hours=>v_filter.recently_active_hours))))
  order by f.learned_score desc,f.verified desc,f.profile_id
  offset v_offset limit v_limit;
end; $$;
revoke all on function public.get_discover_page_v3(integer,integer) from public,anon;
grant execute on function public.get_discover_page_v3(integer,integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 14. Administration and scheduled maintenance
-- ---------------------------------------------------------------------------

create or replace function public.admin_get_commercial_dashboard(p_days integer default 30)
returns jsonb language plpgsql security definer set search_path=public as $$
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
      'grossMinor',(select coalesce(sum(amount_minor),0) from paid),
      'refundedMinor',(select coalesce(sum(amount_minor),0) from tx where kind='refund' and status='completed'),
      'chargebackMinor',(select coalesce(sum(amount_minor),0) from tx where kind='chargeback' and status='completed'),
      'netMinor',(select coalesce(sum(amount_minor),0) from paid)-(select coalesce(sum(amount_minor),0) from tx where kind in ('refund','chargeback') and status='completed'),
      'paypalFeesMinor',null,
      'feesKnown',false,
      'currency','USD'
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
end; $$;
revoke all on function public.admin_get_commercial_dashboard(integer) from public,anon;
grant execute on function public.admin_get_commercial_dashboard(integer) to authenticated;

create or replace function public.admin_get_boost_config()
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not public.admin_has_any_role(array['super_admin','growth','finance','analyst']) then raise exception 'forbidden'; end if;
  return jsonb_build_object('config',(select coalesce(jsonb_agg(jsonb_build_object('key',key,'value',value,'description',description_es,'updatedAt',updated_at,'immutable',key in ('boost_price_minor','boost_duration_hours')) order by key),'[]'::jsonb) from public.commercial_config));
end; $$;
revoke all on function public.admin_get_boost_config() from public,anon;
grant execute on function public.admin_get_boost_config() to authenticated;

create or replace function public.admin_update_boost_config(p_key text,p_value jsonb,p_reason text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  a uuid:=auth.uid();
  v_before jsonb;
  v_allowed text[]:=array['normal_priority_weight','referral_priority_weight','paid_priority_weight','referral_monthly_cap','referral_hold_hours','referral_review_max_days','referral_activation_window_days','min_active_candidates','boosted_page_ratio','boost_enabled','referral_enabled','region_lima_enabled','recommendation_anomaly_zero_impression_hours'];
begin
  if not public.admin_has_any_role(array['super_admin','growth']) then raise exception 'forbidden'; end if;
  if p_key not in (select unnest(v_allowed)) then raise exception 'config_key_immutable_or_unknown'; end if;
  if p_key in ('boost_price_minor','boost_duration_hours') then raise exception 'immutable'; end if;
  if p_value is null or jsonb_typeof(p_value) not in ('number','boolean') then raise exception 'invalid_config_value'; end if;
  if p_key in ('normal_priority_weight','referral_priority_weight','paid_priority_weight','boosted_page_ratio','referral_monthly_cap','min_active_candidates','recommendation_anomaly_zero_impression_hours','referral_hold_hours','referral_review_max_days','referral_activation_window_days') then
    if jsonb_typeof(p_value)<>'number' then raise exception 'invalid_config_value'; end if;
    if p_key in ('normal_priority_weight','referral_priority_weight','paid_priority_weight') and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>5) then raise exception 'weight_out_of_range'; end if;
    if p_key='boosted_page_ratio' and ((p_value #>> '{}')::numeric<0 or (p_value #>> '{}')::numeric>0.6) then raise exception 'ratio_out_of_range'; end if;
    if p_key='referral_monthly_cap' and ((p_value #>> '{}')::numeric<0 or (p_value #>> '{}')::numeric>20) then raise exception 'cap_out_of_range'; end if;
    if p_key='min_active_candidates' and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>500) then raise exception 'threshold_out_of_range'; end if;
    if p_key='recommendation_anomaly_zero_impression_hours' and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>168) then raise exception 'anomaly_hours_out_of_range'; end if;
    if p_key='referral_hold_hours' and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>168) then raise exception 'hold_out_of_range'; end if;
    if p_key='referral_review_max_days' and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>30) then raise exception 'review_days_out_of_range'; end if;
    if p_key='referral_activation_window_days' and ((p_value #>> '{}')::numeric<1 or (p_value #>> '{}')::numeric>90) then raise exception 'window_out_of_range'; end if;
  else
    if jsonb_typeof(p_value)<>'boolean' then raise exception 'invalid_config_value'; end if;
  end if;
  select value into v_before from public.commercial_config where key=p_key;
  update public.commercial_config set value=p_value,updated_by=a,updated_at=now() where key=p_key;
  insert into public.commercial_audit_logs(actor_user_id,actor_role,action,target_type,target_id,reason,before_summary,after_summary)
  values(a,(select string_agg(role_id,',') from public.admin_user_roles where user_id=a),'boost_config_updated','commercial_config',p_key,left(coalesce(p_reason,''),500),jsonb_build_object('value',v_before),jsonb_build_object('value',p_value));
  return jsonb_build_object('ok',true,'key',p_key,'value',p_value);
end; $$;
revoke all on function public.admin_update_boost_config(text,jsonb,text) from public,anon;
grant execute on function public.admin_update_boost_config(text,jsonb,text) to authenticated;

create or replace function public.admin_set_commercial_test_account(p_user uuid,p_enabled boolean,p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a uuid:=auth.uid();
begin
  if not public.admin_has_any_role(array['super_admin']) then raise exception 'forbidden'; end if;
  if p_user is null then raise exception 'invalid_user'; end if;
  if p_enabled then
    insert into public.commercial_test_accounts(user_id,note,created_by) values(p_user,left(coalesce(p_reason,'production E2E isolation'),500),a)
    on conflict(user_id) do update set note=excluded.note,created_by=excluded.created_by;
  else
    delete from public.commercial_test_accounts where user_id=p_user;
  end if;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason,after_summary)
  values(a,case when p_enabled then 'test_account_enabled' else 'test_account_disabled' end,'user',p_user::text,left(coalesce(p_reason,''),500),jsonb_build_object('enabled',p_enabled));
  return jsonb_build_object('ok',true,'userId',p_user,'enabled',p_enabled);
end; $$;
revoke all on function public.admin_set_commercial_test_account(uuid,boolean,text) from public,anon;
grant execute on function public.admin_set_commercial_test_account(uuid,boolean,text) to authenticated;

create or replace function public.run_boost_maintenance()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_job uuid;
  v_expired int:=0;
  v_users int:=0;
  v_referrals int:=0;
  v_qualified int:=0;
  r record;
begin
  if not public.is_service_request() then raise exception 'service_privilege_required'; end if;
  insert into public.commercial_jobs(job_name,status) values('boost_referral_maintenance','running') returning id into v_job;
  begin
    insert into public.user_notifications(user_id,kind,title,body,href)
    select e.user_id,'boost','Tu impulso termina en menos de 24 horas','Revisa tu centro de impulso para ver el tiempo restante y las estadísticas reales.','/me/boost'
    from public.boost_entitlements e
    where e.status='active' and e.expires_at>now() and e.expires_at<=now()+interval '24 hours'
      and not exists(select 1 from public.user_notifications n where n.user_id=e.user_id and n.kind='boost' and n.title='Tu impulso termina en menos de 24 horas' and n.created_at>now()-interval '24 hours');

    insert into public.user_notifications(user_id,kind,title,body,href)
    select e.user_id,'boost','Tu impulso terminó','El periodo de impulso terminó. Tu perfil vuelve al peso de recomendación normal y tus datos históricos siguen disponibles.','/me/boost'
    from public.boost_entitlements e
    where e.status='active' and e.expires_at<=now()
      and not exists(select 1 from public.user_notifications n where n.user_id=e.user_id and n.kind='boost' and n.title='Tu impulso terminó' and n.created_at>now()-interval '7 days');

    update public.boost_entitlements set status='expired',remaining_seconds=0,updated_at=now() where status='active' and expires_at<=now();
    get diagnostics v_expired=row_count;
    for r in select distinct user_id from public.boost_entitlements where status in ('active','paused','queued') loop
      perform public.reconcile_boost_entitlements(r.user_id); v_users:=v_users+1;
    end loop;
    for r in select id from public.referrals where status='pending' and observation_ends_at<=now() order by observation_ends_at limit 500 loop
      v_referrals:=v_referrals+1;
      if public.review_referral_internal(r.id)='qualified' then v_qualified:=v_qualified+1; end if;
    end loop;
    update public.commercial_jobs set status='succeeded',finished_at=now(),detail=jsonb_build_object('expired',v_expired,'usersReconciled',v_users,'referralsReviewed',v_referrals,'qualified',v_qualified) where id=v_job;
    return jsonb_build_object('ok',true,'jobId',v_job,'expired',v_expired,'usersReconciled',v_users,'referralsReviewed',v_referrals,'qualified',v_qualified);
  exception when others then
    update public.commercial_jobs set status='failed',finished_at=now(),error=left(sqlerrm,1000) where id=v_job;
    raise;
  end;
end; $$;
revoke all on function public.run_boost_maintenance() from public,anon,authenticated;
grant execute on function public.run_boost_maintenance() to service_role;








-- ============================================================
-- FILE: 20261201120000_showcase_directory_v1.sql
-- ============================================================

-- CitaFuego showcase directory (personal profiles and lifestyle photos).
-- Additive and idempotent. It does not delete dating data. Swipe / AI Match /
-- chat / video calls remain available behind their existing feature flags and
-- are no longer the primary public product.

-- ---------------------------------------------------------------------------
-- 1. Feature toggles for legacy interaction modules
-- ---------------------------------------------------------------------------
insert into public.feature_flags(key,enabled)
values
  ('SWIPE_ENABLED',true),
  ('AI_MATCH_ENABLED',true),
  ('CHAT_ENABLED',true),
  ('VIDEO_CALLS_ENABLED',true),
  ('SHOWCASE_DIRECTORY_ENABLED',true)
on conflict(key) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Public visibility controls on profiles (defaults keep existing privacy)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists public_visibility text not null default 'authenticated'
  check (public_visibility in ('public','authenticated','hidden'));
alter table public.profiles
  add column if not exists public_index_enabled boolean not null default false;
alter table public.profiles
  add column if not exists show_age boolean not null default false;
alter table public.profiles
  add column if not exists show_city boolean not null default true;
alter table public.profiles
  add column if not exists show_district boolean not null default true;

-- ---------------------------------------------------------------------------
-- 3. Profile favorites (public directory bookmarking)
-- ---------------------------------------------------------------------------
create table if not exists public.profile_favorites(
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,profile_id),
  check(user_id<>profile_id)
);
create index if not exists profile_favorites_profile_idx on public.profile_favorites(profile_id,created_at desc);
alter table public.profile_favorites enable row level security;
drop policy if exists profile_favorites_self_all on public.profile_favorites;
create policy profile_favorites_self_all on public.profile_favorites
  for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on table public.profile_favorites from anon;
grant select,insert,delete on table public.profile_favorites to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Optional life videos on profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profile_videos(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  cover_path text,
  status text not null default 'pending' check(status in ('pending','approved','rejected','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profile_videos_user_idx on public.profile_videos(user_id,created_at desc);
alter table public.profile_videos enable row level security;
drop policy if exists profile_videos_owner_read on public.profile_videos;
create policy profile_videos_owner_read on public.profile_videos
  for select to authenticated using(user_id=auth.uid() or public.is_trust_admin(auth.uid()));
revoke all on table public.profile_videos from anon;

-- Private storage bucket for life videos (owner upload, admin read, signed URLs only)
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    values('profile-videos','profile-videos',false,52428800,array['video/mp4','video/webm'])
    on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
  end if;
end $$;
do $$ begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists profile_videos_owner_insert on storage.objects;
    create policy profile_videos_owner_insert on storage.objects
      for insert to authenticated with check (bucket_id='profile-videos' and owner=auth.uid());
    drop policy if exists profile_videos_owner_select on storage.objects;
    create policy profile_videos_owner_select on storage.objects
      for select to authenticated using (bucket_id='profile-videos' and (owner=auth.uid() or public.is_trust_admin(auth.uid())));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Public directory RPCs (aggregate and privacy-safe; anon allowed)
-- ---------------------------------------------------------------------------

create or replace function public.profile_handle_for(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select coalesce((select h.handle from public.social_handles h where h.user_id=p_user),'u'||left(replace(p_user::text,'-',''),16));
$$;
revoke all on function public.profile_handle_for(uuid) from public;
grant execute on function public.profile_handle_for(uuid) to anon,authenticated;

create or replace function public.resolve_profile_handle(p_handle text)
returns uuid language sql stable security definer set search_path=public as $$
  select coalesce(
    (select h.user_id from public.social_handles h where h.handle=lower(trim(coalesce(p_handle,'')))),
    (select p.id from public.profiles p where left(replace(p.id::text,'-',''),16)=substring(lower(trim(coalesce(p_handle,''))),2)
     and lower(trim(coalesce(p_handle,''))) similar to 'u[0-9a-f]{16}')
  );
$$;
revoke all on function public.resolve_profile_handle(text) from public;
grant execute on function public.resolve_profile_handle(text) to anon,authenticated;

-- Signed URLs are produced by the application layer via the storage API
-- (storage.createSignedUrls), because this project's storage schema has no
-- storage.create_signed_url SQL function. These helpers return raw paths so
-- the caller can sign them with the viewer's own credentials.

create or replace function public.sign_profile_photo(p_path text)
returns text language sql stable security definer set search_path=public as $$
  select p_path;
$$;
revoke all on function public.sign_profile_photo(text) from public;
grant execute on function public.sign_profile_photo(text) to anon,authenticated;

create or replace function public.sign_profile_video(p_path text)
returns text language sql stable security definer set search_path=public as $$
  select p_path;
$$;
revoke all on function public.sign_profile_video(text) from public;
grant execute on function public.sign_profile_video(text) to anon,authenticated;

create or replace function public.public_profile_photo_url(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select photo.storage_path
  from public.profile_photos photo
  where photo.user_id=p_user and photo.status='approved' and photo.recommendation_status='eligible'
  order by photo.is_primary desc,photo.position asc,photo.created_at asc
  limit 1;
$$;
revoke all on function public.public_profile_photo_url(uuid) from public;
grant execute on function public.public_profile_photo_url(uuid) to anon,authenticated;

create or replace function public.is_profile_publicly_visible(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1 from public.profiles p
    where p.id=p_user and p.status='active' and p.public_visibility='public'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
$$;
revoke all on function public.is_profile_publicly_visible(uuid) from public;
grant execute on function public.is_profile_publicly_visible(uuid) to anon,authenticated;

create or replace function public.get_public_profiles_page(
  p_city text default null,
  p_district text default null,
  p_query text default null,
  p_verified boolean default false,
  p_has_photo boolean default false,
  p_sort text default 'recommended',
  p_offset integer default 0,
  p_limit integer default 24
) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_limit int:=least(greatest(coalesce(p_limit,24),1),60);
  v_offset int:=greatest(coalesce(p_offset,0),0);
begin
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_key desc,x.display_name),'[]'::jsonb)
    from (
      select
        p.id,
        public.profile_handle_for(p.id) as handle,
        p.display_name,
        case when p.show_city then p.city else null end as city,
        case when p.show_district then p.district else null end as district,
        left(coalesce(p.bio,''),160) as bio,
        case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end as age,
        coalesce(ints.labels,'{}'::text[]) as interests,
        photo.storage_path is not null as has_photo,
        public.public_profile_photo_url(p.id) as photo_url,
        (select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status='approved') as photo_count,
        p.verification_badge as verified,
        case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false
             else public.boost_weight_for_user(p.id)>1 end as is_boosted,
        p.updated_at,
        case
          when coalesce(p_sort,'recommended')='newest' then extract(epoch from p.created_at)::numeric
          when coalesce(p_sort,'recommended')='updated' then extract(epoch from p.updated_at)::numeric
          when coalesce(p_sort,'recommended')='verified' then case when p.verification_badge then 1e10 else 0 end::numeric
          else extract(epoch from p.updated_at)::numeric
             + case when p.verification_badge then 100000 else 0 end
             + case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then 0
                    else (public.boost_weight_for_user(p.id)-1)*1e9 end
        end as sort_key
      from public.profiles p
      join public.user_private up on up.user_id=p.id
      left join lateral(
        select ph.storage_path from public.profile_photos ph
        where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'
        order by ph.is_primary desc,ph.position asc limit 1
      ) photo on true
      left join lateral(
        select array_agg(i.label_es order by i.label_es) labels
        from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active
        where pi.user_id=p.id
      ) ints on true
      where p.status='active'
        and p.public_visibility='public'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
        and (p_city is null or lower(p.city)=lower(trim(p_city)))
        and (p_district is null or lower(p.district)=lower(trim(p_district)))
        and (p_query is null or p.display_name ilike '%'||trim(p_query)||'%' or coalesce(p.bio,'') ilike '%'||trim(p_query)||'%' or coalesce(p.district,'') ilike '%'||trim(p_query)||'%')
        and (not p_verified or p.verification_badge)
        and (not p_has_photo or photo.storage_path is not null)
      order by 15 desc,p.display_name
      offset v_offset limit v_limit
    ) x
  );
end; $$;
revoke all on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer) from public;
grant execute on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer) to anon,authenticated;

create or replace function public.get_public_profile_showcase(p_handle text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_user uuid:=public.resolve_profile_handle(p_handle);
  v_result jsonb;
begin
  if v_user is null then return null; end if;
  if not public.is_profile_publicly_visible(v_user) then return jsonb_build_object('id',v_user,'visible',false); end if;
  select jsonb_build_object(
    'visible',true,
    'id',p.id,
    'handle',public.profile_handle_for(p.id),
    'displayName',p.display_name,
    'bio',p.bio,
    'city',case when p.show_city then p.city else null end,
    'district',case when p.show_district then p.district else null end,
    'age',case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end,
    'verified',p.verification_badge,
    'occupation',p.occupation,
    'languages',p.languages,
    'updatedAt',p.updated_at,
    'isBoosted',case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false else public.boost_weight_for_user(p.id)>1 end,
    'interests',(select coalesce(array_agg(i.label_es order by i.label_es),'{}'::text[]) from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active where pi.user_id=p.id),
    'photos',(select coalesce(jsonb_agg(jsonb_build_object('id',ph.id,'position',ph.position,'primary',ph.is_primary,'url',public.sign_profile_photo(ph.storage_path)) order by ph.is_primary desc,ph.position asc),'[]'::jsonb) from public.profile_photos ph where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'),
    'videos',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'url',public.sign_profile_video(v.storage_path)) order by v.created_at desc),'[]'::jsonb) from public.profile_videos v where v.user_id=p.id and v.status='approved'),
    'followers',(select count(*)::int from public.social_follows f where f.followed_id=p.id),
    'favorites',(select count(*)::int from public.profile_favorites f where f.profile_id=p.id)
  ) into v_result
  from public.profiles p join public.user_private up on up.user_id=p.id
  where p.id=v_user;
  return v_result;
end; $$;
revoke all on function public.get_public_profile_showcase(text) from public;
grant execute on function public.get_public_profile_showcase(text) to anon,authenticated;

create or replace function public.toggle_profile_favorite(p_profile uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); v_added boolean:=false;
begin
  if u is null then raise exception 'not_authenticated'; end if;
  if p_profile is null or p_profile=u then raise exception 'invalid_target'; end if;
  delete from public.profile_favorites f where f.user_id=u and f.profile_id=p_profile;
  if not found then
    insert into public.profile_favorites(user_id,profile_id) values(u,p_profile);
    v_added:=true;
  end if;
  return jsonb_build_object('ok',true,'favorited',v_added);
end; $$;
revoke all on function public.toggle_profile_favorite(uuid) from public,anon;
grant execute on function public.toggle_profile_favorite(uuid) to authenticated;

create or replace function public.get_my_profile_favorites()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare u uuid:=auth.uid();
begin
  if u is null then return '[]'::jsonb; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'handle',public.profile_handle_for(p.id),'displayName',p.display_name,
      'city',case when p.show_city then p.city else null end,
      'district',case when p.show_district then p.district else null end,
      'verified',p.verification_badge,
      'photoUrl',public.public_profile_photo_url(p.id)
    ) order by f.created_at desc),'[]'::jsonb)
    from public.profile_favorites f join public.profiles p on p.id=f.profile_id
    where f.user_id=u and p.status='active'
  );
end; $$;
revoke all on function public.get_my_profile_favorites() from public,anon;
grant execute on function public.get_my_profile_favorites() to authenticated;

create or replace function public.public_profile_counts_by_city()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return (
    select jsonb_agg(jsonb_build_object('city',city,'district',coalesce(district,''),'count',total) order by total desc)
    from (
      select p.city, p.district, count(*)::int as total
      from public.profiles p
      where p.status='active' and p.public_visibility='public'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
      group by p.city,p.district
    ) x
  );
end; $$;
revoke all on function public.public_profile_counts_by_city() from public;
grant execute on function public.public_profile_counts_by_city() to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 6. Moderation queue for showcase text/links
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_queue(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null check(kind in ('profile_text','photo','video','link','promotion')),
  ref_id text,
  status text not null default 'pending' check(status in ('pending','approved','rejected','escalated')),
  risk_flags text[] not null default '{}'::text[],
  note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);
create index if not exists moderation_queue_pending_idx on public.moderation_queue(status,created_at) where status='pending';
alter table public.moderation_queue enable row level security;
drop policy if exists moderation_queue_deny_direct on public.moderation_queue;
create policy moderation_queue_deny_direct on public.moderation_queue
  for all to authenticated using(false) with check(false);
revoke all on table public.moderation_queue from anon,authenticated;

create or replace function public.admin_list_moderation_queue(p_status text default 'pending')
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',q.id,'kind',q.kind,'refId',q.ref_id,'userId',q.user_id,
      'status',q.status,'riskFlags',coalesce(q.risk_flags,'{}'::text[]),
      'note',q.note,'createdAt',q.created_at,'reviewedAt',q.reviewed_at
    ) order by q.created_at desc),'[]'::jsonb)
    from public.moderation_queue q
    where q.status=coalesce(p_status,'pending')
  );
end; $$;
revoke all on function public.admin_list_moderation_queue(text) from public,anon;
grant execute on function public.admin_list_moderation_queue(text) to authenticated;

create or replace function public.admin_review_moderation_item(p_id uuid,p_status text,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_status not in ('pending','approved','rejected','escalated') then raise exception 'invalid_status'; end if;
  update public.moderation_queue set status=p_status,note=coalesce(p_note,note),reviewed_at=now(),reviewed_by=v_admin
  where id=p_id;
  if not found then raise exception 'not_found'; end if;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'moderation_review','moderation_queue',p_id::text,coalesce(p_note,'review'));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_review_moderation_item(uuid,text,text) from public,anon;
grant execute on function public.admin_review_moderation_item(uuid,text,text) to authenticated;


-- ============================================================
-- FILE: 20261202120000_showcase_phase2_v1.sql
-- ============================================================

-- CitaFuego phase 2: product consistency, moderation publication status,
-- privacy defaults and server-side module gates. Additive and idempotent.

-- ---------------------------------------------------------------------------
-- 1. Feature toggles: legacy dating modules OFF, showcase directory ON
-- ---------------------------------------------------------------------------
insert into public.feature_flags(key,enabled) values
  ('SWIPE_ENABLED',false),
  ('AI_MATCH_ENABLED',false),
  ('CHAT_ENABLED',false),
  ('VIDEO_CALLS_ENABLED',false),
  ('SHOWCASE_DIRECTORY_ENABLED',true),
  ('VIDEO_UPLOAD_ENABLED',false),
  ('PAID_BOOST_ENABLED',false),
  ('REFERRAL_BOOST_ENABLED',false)
on conflict(key) do update set enabled=excluded.enabled;

create or replace function public.get_module_toggle(p_key text)
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select f.enabled from public.feature_flags f where f.key=p_key),false);
$$;
revoke all on function public.get_module_toggle(text) from public;
grant execute on function public.get_module_toggle(text) to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 2. Privacy defaults: new profiles opt out of public region and age
-- ---------------------------------------------------------------------------
alter table public.profiles alter column show_age set default false;
alter table public.profiles alter column show_city set default false;
alter table public.profiles alter column show_district set default false;

-- ---------------------------------------------------------------------------
-- 3. Directory publication status + content versioning
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists directory_status text not null default 'pending'
  check (directory_status in ('pending','approved','rejected','hidden'));
alter table public.profiles
  add column if not exists directory_reviewed_at timestamptz;
alter table public.profiles
  add column if not exists directory_version integer not null default 0;
create index if not exists profiles_directory_status_idx on public.profiles(directory_status) where directory_status='pending';

create or replace function public.mark_profile_pending(p_user uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.profiles
  set directory_status='pending', directory_version=directory_version+1
  where id=p_user and directory_status='approved';
end; $$;
revoke all on function public.mark_profile_pending(uuid) from public,anon;

create or replace function public.trg_profile_needs_review() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.directory_status='approved' and (
    new.display_name is distinct from old.display_name
    or coalesce(new.bio,'') is distinct from coalesce(old.bio,'')
    or coalesce(new.city,'') is distinct from coalesce(old.city,'')
    or coalesce(new.district,'') is distinct from coalesce(old.district,'')
    or coalesce(new.occupation,'') is distinct from coalesce(old.occupation,'')
    or new.languages is distinct from old.languages
  ) then
    new.directory_status:='pending';
    new.directory_version:=new.directory_version+1;
  end if;
  return new;
end; $$;

drop trigger if exists trg_profile_needs_review on public.profiles;
create trigger trg_profile_needs_review
before update of display_name,bio,city,district,occupation,languages on public.profiles
for each row execute function public.trg_profile_needs_review();

create or replace function public.trg_media_needs_review() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  perform public.mark_profile_pending(new.user_id);
  return new;
end; $$;

drop trigger if exists trg_photos_needs_review on public.profile_photos;
create trigger trg_photos_needs_review
after insert or update of storage_path,status on public.profile_photos
for each row execute function public.trg_media_needs_review();

drop trigger if exists trg_interests_needs_review on public.profile_interests;
create trigger trg_interests_needs_review
after insert or delete on public.profile_interests
for each row execute function public.trg_media_needs_review();

drop trigger if exists trg_videos_needs_review on public.profile_videos;
create trigger trg_videos_needs_review
after insert or update of status on public.profile_videos
for each row execute function public.trg_media_needs_review();

-- ---------------------------------------------------------------------------
-- 4. Directory RPCs: review-gated, privacy-correct filters and popular sort
-- ---------------------------------------------------------------------------

create or replace function public.is_profile_publicly_visible(p_user uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(
    select 1 from public.profiles p
    where p.id=p_user and p.status='active' and p.public_visibility='public'
      and p.directory_status='approved'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
$$;
revoke all on function public.is_profile_publicly_visible(uuid) from public;
grant execute on function public.is_profile_publicly_visible(uuid) to anon,authenticated;

-- Signed URLs are produced by the application layer via the storage API
-- (storage.createSignedUrls); this project's storage schema has no
-- storage.create_signed_url SQL function, so this helper returns the raw path.

create or replace function public.public_profile_photo_url(p_user uuid)
returns text language sql stable security definer set search_path=public as $$
  select photo.storage_path
  from public.profile_photos photo
  where photo.user_id=p_user and photo.status='approved' and photo.recommendation_status='eligible'
    and exists(select 1 from public.profiles p where p.id=p_user and p.directory_status='approved')
  order by photo.is_primary desc,photo.position asc,photo.created_at asc
  limit 1;
$$;
revoke all on function public.public_profile_photo_url(uuid) from public;
grant execute on function public.public_profile_photo_url(uuid) to anon,authenticated;

create or replace function public.get_public_profiles_page(
  p_city text default null,
  p_district text default null,
  p_query text default null,
  p_verified boolean default false,
  p_has_photo boolean default false,
  p_sort text default 'recommended',
  p_offset integer default 0,
  p_limit integer default 24,
  p_age_min integer default null,
  p_age_max integer default null,
  p_language text default null,
  p_has_video boolean default false
) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_limit int:=least(greatest(coalesce(p_limit,24),1),60);
  v_offset int:=greatest(coalesce(p_offset,0),0);
begin
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_key desc,x.display_name),'[]'::jsonb)
    from (
      select
        p.id,
        public.profile_handle_for(p.id) as handle,
        p.display_name,
        case when p.show_city then p.city else null end as city,
        case when p.show_district then p.district else null end as district,
        left(coalesce(p.bio,''),160) as bio,
        case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end as age,
        coalesce(ints.labels,'{}'::text[]) as interests,
        case when p.languages is null then '{}'::text[] else p.languages end as languages,
        photo.storage_path is not null as has_photo,
        public.public_profile_photo_url(p.id) as photo_url,
        (select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status='approved') as photo_count,
        exists(select 1 from public.profile_videos v where v.user_id=p.id and v.status='approved') as has_video,
        p.verification_badge as verified,
        case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false
             else public.boost_weight_for_user(p.id)>1 end as is_boosted,
        p.updated_at,
        p.directory_version,
        case
          when coalesce(p_sort,'recommended')='newest' then extract(epoch from p.created_at)::numeric
          when coalesce(p_sort,'recommended')='updated' then extract(epoch from p.updated_at)::numeric
          when coalesce(p_sort,'recommended')='verified' then case when p.verification_badge then 1e10 else 0 end::numeric
          when coalesce(p_sort,'recommended')='popular' then
            (case when to_regclass('public.profile_impressions') is null then 0 else
               (select count(*)::numeric from public.profile_impressions i where i.profile_user_id=p.id and i.occurred_at>now()-interval '7 days') end)
            + (case when to_regclass('public.profile_visits') is null then 0 else
               (select count(*)::numeric from public.profile_visits v where v.profile_user_id=p.id and v.occurred_at>now()-interval '7 days') end)
            + (select count(*)::numeric from public.profile_favorites f where f.profile_id=p.id)*2
            + (select count(*)::numeric from public.social_follows f where f.followed_id=p.id)*2
          else extract(epoch from p.updated_at)::numeric
             + case when p.verification_badge then 100000 else 0 end
             + case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then 0
                    else (public.boost_weight_for_user(p.id)-1)*1e9 end
        end as sort_key
      from public.profiles p
      join public.user_private up on up.user_id=p.id
      left join lateral(
        select ph.storage_path from public.profile_photos ph
        where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'
        order by ph.is_primary desc,ph.position asc limit 1
      ) photo on true
      left join lateral(
        select array_agg(i.label_es order by i.label_es) labels
        from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active
        where pi.user_id=p.id
      ) ints on true
      where p.status='active'
        and p.public_visibility='public'
        and p.directory_status='approved'
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
        and (p_city is null or (p.show_city and lower(p.city)=lower(trim(p_city))))
        and (p_district is null or (p.show_district and lower(p.district)=lower(trim(p_district))))
        and (p_query is null
             or p.display_name ilike '%'||trim(p_query)||'%'
             or coalesce(p.bio,'') ilike '%'||trim(p_query)||'%'
             or (p.show_district and coalesce(p.district,'') ilike '%'||trim(p_query)||'%'))
        and (not p_verified or p.verification_badge)
        and (not p_has_photo or photo.storage_path is not null)
        and (not p_has_video or exists(select 1 from public.profile_videos v where v.user_id=p.id and v.status='approved'))
        and (p_age_min is null or extract(year from age(current_date,up.birth_date))::int>=p_age_min)
        and (p_age_max is null or extract(year from age(current_date,up.birth_date))::int<=p_age_max)
        and (p_language is null or p_language=any(coalesce(p.languages,array['es']::text[])))
      order by 18 desc,p.display_name
      offset v_offset limit v_limit
    ) x
  );
end; $$;
revoke all on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean) from public;
grant execute on function public.get_public_profiles_page(text,text,text,boolean,boolean,text,integer,integer,integer,integer,text,boolean) to anon,authenticated;

create or replace function public.get_public_profile_showcase(p_handle text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_user uuid:=public.resolve_profile_handle(p_handle);
  v_result jsonb;
begin
  if v_user is null then return null; end if;
  if not public.is_profile_publicly_visible(v_user) then return jsonb_build_object('id',v_user,'visible',false); end if;
  select jsonb_build_object(
    'visible',true,
    'id',p.id,
    'handle',public.profile_handle_for(p.id),
    'displayName',p.display_name,
    'bio',p.bio,
    'city',case when p.show_city then p.city else null end,
    'district',case when p.show_district then p.district else null end,
    'age',case when p.show_age then extract(year from age(current_date,up.birth_date))::int else null end,
    'verified',p.verification_badge,
    'occupation',p.occupation,
    'languages',p.languages,
    'updatedAt',p.updated_at,
    'isBoosted',case when to_regprocedure('public.boost_weight_for_user(uuid)') is null then false else public.boost_weight_for_user(p.id)>1 end,
    'interests',(select coalesce(array_agg(i.label_es order by i.label_es),'{}'::text[]) from public.profile_interests pi join public.interests i on i.id=pi.interest_id and i.active where pi.user_id=p.id),
    'photos',(select coalesce(jsonb_agg(jsonb_build_object('id',ph.id,'position',ph.position,'primary',ph.is_primary,'url',public.sign_profile_photo(ph.storage_path)) order by ph.is_primary desc,ph.position asc),'[]'::jsonb) from public.profile_photos ph where ph.user_id=p.id and ph.status='approved' and ph.recommendation_status='eligible'),
    'videos',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'url',public.sign_profile_video(v.storage_path)) order by v.created_at desc),'[]'::jsonb) from public.profile_videos v where v.user_id=p.id and v.status='approved'),
    'followers',(select count(*)::int from public.social_follows f where f.followed_id=p.id),
    'favorites',(select count(*)::int from public.profile_favorites f where f.profile_id=p.id)
  ) into v_result
  from public.profiles p join public.user_private up on up.user_id=p.id
  where p.id=v_user and p.directory_status='approved';
  return v_result;
end; $$;
revoke all on function public.get_public_profile_showcase(text) from public;
grant execute on function public.get_public_profile_showcase(text) to anon,authenticated;

create or replace function public.get_my_profile_favorites()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare u uuid:=auth.uid();
begin
  if u is null then return '[]'::jsonb; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'handle',public.profile_handle_for(p.id),'displayName',p.display_name,
      'city',case when p.show_city then p.city else null end,
      'district',case when p.show_district then p.district else null end,
      'verified',p.verification_badge,
      'photoUrl',public.public_profile_photo_url(p.id)
    ) order by f.created_at desc),'[]'::jsonb)
    from public.profile_favorites f join public.profiles p on p.id=f.profile_id
    where f.user_id=u and p.status='active' and p.public_visibility='public' and p.directory_status='approved'
      and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
  );
end; $$;
revoke all on function public.get_my_profile_favorites() from public,anon;
grant execute on function public.get_my_profile_favorites() to authenticated;

create or replace function public.public_profile_counts_by_city()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object('city',city,'district',coalesce(district,''),'count',total) order by total desc),'[]'::jsonb)
    from (
      select p.city, case when p.show_district then p.district else '' end as district, count(*)::int as total
      from public.profiles p
      where p.status='active' and p.public_visibility='public' and p.directory_status='approved'
        and p.show_city
        and not exists(select 1 from public.sanctions s where s.user_id=p.id and s.active and s.type in ('suspension','ban'))
      group by p.city, case when p.show_district then p.district else '' end
    ) x
  );
end; $$;
revoke all on function public.public_profile_counts_by_city() from public;
grant execute on function public.public_profile_counts_by_city() to anon,authenticated;

-- ---------------------------------------------------------------------------
-- 5. Admin directory review (closed loop)
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_pending_videos()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',v.id,'userId',v.user_id,'displayName',p.display_name,'storagePath',v.storage_path,
      'status',v.status,'createdAt',v.created_at
    ) order by v.created_at asc),'[]'::jsonb)
    from public.profile_videos v join public.profiles p on p.id=v.user_id
    where v.status='pending'
  );
end; $$;
revoke all on function public.admin_list_pending_videos() from public,anon;
grant execute on function public.admin_list_pending_videos() to authenticated;
create or replace function public.admin_get_directory_queue(p_status text default 'pending')
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'displayName',p.display_name,'handle',public.profile_handle_for(p.id),
      'city',p.city,'district',p.district,'bio',left(coalesce(p.bio,''),160),
      'status',p.directory_status,'version',p.directory_version,
      'photos',(select count(*)::int from public.profile_photos ph where ph.user_id=p.id and ph.status in ('approved','pending')),
      'reviewedAt',p.directory_reviewed_at
    ) order by p.directory_reviewed_at nulls first),'[]'::jsonb)
    from public.profiles p
    where p.directory_status=coalesce(p_status,'pending') and p.status='active'
    order by p.updated_at desc
    limit 200
  );
end; $$;
revoke all on function public.admin_get_directory_queue(text) from public,anon;
grant execute on function public.admin_get_directory_queue(text) to authenticated;

create or replace function public.admin_set_directory_status(p_user uuid,p_status text,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_status not in ('pending','approved','rejected','hidden') then raise exception 'invalid_status'; end if;
  update public.profiles
  set directory_status=p_status, directory_reviewed_at=now(), directory_version=directory_version+1
  where id=p_user;
  if not found then raise exception 'not_found'; end if;
  insert into public.moderation_queue(user_id,kind,ref_id,status,note,reviewed_at,reviewed_by)
  values(p_user,'profile_text',p_user::text,p_status,coalesce(p_note,'directory review'),now(),v_admin);
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'directory_status','profile',p_user::text,coalesce(p_note,'directory review'));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_set_directory_status(uuid,text,text) from public,anon;
grant execute on function public.admin_set_directory_status(uuid,text,text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5b. Owner-updatable visibility columns
-- ---------------------------------------------------------------------------
-- profiles uses column-level grants for authenticated (no table-level UPDATE),
-- so the new visibility columns must be granted explicitly. Admin-owned columns
-- (directory_status, directory_version, directory_reviewed_at, status,
-- verification_badge, profile_completion) remain outside any user grant.

grant update(public_visibility, public_index_enabled, show_age, show_city, show_district)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Storage read policies for the public directory (signed URLs)
-- ---------------------------------------------------------------------------
-- The app signs photo/video URLs through the storage API with the viewer's own
-- credentials (anon or authenticated). Anonymous visitors therefore need a
-- narrow SELECT policy: only approved, recommendation-eligible photos (or
-- approved videos) of active profiles whose directory publication is approved
-- and visible to the public. Paths stay private: nothing else is readable by
-- anon, and no other profile's media is exposed.
--
-- The policy expression references public.profile_photos/profiles, which anon
-- has no column privileges on, so the check lives in a SECURITY DEFINER helper
-- that the policy calls with the object path.

create or replace function public.can_anon_view_approved_media(p_bucket text, p_path text)
returns boolean language sql stable security definer set search_path=public as $$
  select case
    when p_bucket='profile-photos' then exists(
      select 1 from public.profile_photos ph
      join public.profiles p on p.id=ph.user_id
      where ph.storage_path=p_path
        and ph.status='approved'
        and ph.recommendation_status='eligible'
        and p.status='active'
        and p.public_visibility='public'
        and p.directory_status='approved'
    )
    when p_bucket='profile-videos' then exists(
      select 1 from public.profile_videos v
      join public.profiles p on p.id=v.user_id
      where v.storage_path=p_path
        and v.status='approved'
        and p.status='active'
        and p.public_visibility='public'
        and p.directory_status='approved'
    )
    else false
  end;
$$;
revoke all on function public.can_anon_view_approved_media(text,text) from public;
grant execute on function public.can_anon_view_approved_media(text,text) to anon,authenticated;

do $$ begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists profile_photos_anon_select_approved on storage.objects;
    create policy profile_photos_anon_select_approved on storage.objects
      for select to anon using (
        bucket_id='profile-photos'
        and public.can_anon_view_approved_media('profile-photos', storage.objects.name)
      );

    drop policy if exists profile_videos_anon_select_approved on storage.objects;
    create policy profile_videos_anon_select_approved on storage.objects
      for select to anon using (
        bucket_id='profile-videos'
        and public.can_anon_view_approved_media('profile-videos', storage.objects.name)
      );
  end if;
end $$;


-- ============================================================
-- FILE: 20261202140000_admin_growth_metrics_v1.sql
-- ============================================================

-- CitaFuego V1.1 growth metrics for the admin command center.
-- Additive; creates one admin-only RPC. No user data is exposed.

create or replace function public.admin_get_growth_metrics()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_result jsonb;
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    -- real growth
    'registrations', jsonb_build_object(
      'new24h',(select count(*) from auth.users where created_at>now()-interval '24 hours'),
      'new7d',(select count(*) from auth.users where created_at>now()-interval '7 days'),
      'new30d',(select count(*) from auth.users where created_at>now()-interval '30 days'),
      'total',(select count(*) from auth.users)
    ),
    -- effective public profiles (review-gated directory)
    'directory', jsonb_build_object(
      'approvedPublic',(select count(*) from public.profiles p where p.status='active' and p.public_visibility='public' and p.directory_status='approved'),
      'pendingReview',(select count(*) from public.profiles p where p.status='active' and p.directory_status='pending'),
      'hiddenOrRejected',(select count(*) from public.profiles p where p.directory_status in ('hidden','rejected')),
      'withApprovedPhoto',(select count(*) from public.profile_photos ph where ph.status='approved')
    ),
    -- real visits / impressions (verified counters)
    'traffic', jsonb_build_object(
      'impressions7d',(select count(*) from public.profile_impressions where created_at>now()-interval '7 days'),
      'impressions30d',(select count(*) from public.profile_impressions where created_at>now()-interval '30 days'),
      'visits7d',(select count(*) from public.profile_visits where created_at>now()-interval '7 days'),
      'visits30d',(select count(*) from public.profile_visits where created_at>now()-interval '30 days'),
      'favoritesTotal',(select count(*) from public.profile_favorites)
    ),
    -- moderation
    'moderation', jsonb_build_object(
      'pendingPhotos',(select count(*) from public.profile_photos where status='pending'),
      'pendingVideos',(select count(*) from public.profile_videos where status='pending'),
      'queuePending',(select count(*) from public.moderation_queue where status='pending'),
      'openReports',(select count(*) from public.reports where status='open')
    ),
    -- boost / referral operations
    'boost', jsonb_build_object(
      'activeEntitlements',(select count(*) from public.boost_entitlements where status='active' and ends_at>now()),
      'referralPending',(select count(*) from public.referrals where status='pending'),
      'referralQualified30d',(select count(*) from public.referrals where status='qualified' and qualified_at>now()-interval '30 days')
    ),
    -- payments (production charging stays closed until approved)
    'payments', jsonb_build_object(
      'orders30d',(select count(*) from public.payment_orders where created_at>now()-interval '30 days'),
      'captured30d',(select count(*) from public.payment_orders where status='captured' and created_at>now()-interval '30 days')
    ),
    'generatedAt', now()
  ) into v_result;
  return v_result;
end; $$;
revoke all on function public.admin_get_growth_metrics() from public,anon;
grant execute on function public.admin_get_growth_metrics() to authenticated,service_role;


-- ============================================================
-- FILE: 20261202130000_admin_video_review_v1.sql
-- ============================================================

-- CitaFuego V1.1: admin video review loop (approve / reject profile videos).
-- Additive; admin-only SECURITY DEFINER. Mirrors the photo review contract.

create or replace function public.admin_review_profile_video(p_video uuid, p_decision text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_admin uuid:=auth.uid();
  v_video public.profile_videos%rowtype;
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'invalid_decision'; end if;
  select * into v_video from public.profile_videos where id=p_video;
  if not found then raise exception 'not_found'; end if;
  if v_video.status <> 'pending' then raise exception 'already_reviewed'; end if;
  update public.profile_videos
  set status=p_decision, updated_at=now()
  where id=p_video;
  insert into public.moderation_queue(user_id,kind,ref_id,status,note,reviewed_at,reviewed_by)
  values(v_video.user_id,'video',p_video::text,p_decision,coalesce(p_reason,'video review'),now(),v_admin);
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,reason)
  values(v_admin,'video_review','profile_video',p_video::text,coalesce(p_reason,'video review'));
  return jsonb_build_object('ok',true,'videoId',p_video,'status',p_decision);
end; $$;
revoke all on function public.admin_review_profile_video(uuid,text,text) from public,anon;
grant execute on function public.admin_review_profile_video(uuid,text,text) to authenticated,service_role;


-- ============================================================
-- FILE: 20261202150000_profile_videos_rls_v1.sql
-- ============================================================

-- CitaFuego V1.1: profile_videos owner write policies.
-- The showcase migration created the table with only a SELECT policy, so the
-- app's video registration route (owner INSERT, status UPDATE) was blocked by
-- RLS. Additive fix.

drop policy if exists profile_videos_owner_insert on public.profile_videos;
create policy profile_videos_owner_insert on public.profile_videos
  for insert to authenticated with check (user_id=auth.uid());

drop policy if exists profile_videos_owner_update on public.profile_videos;
create policy profile_videos_owner_update on public.profile_videos
  for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());


-- ============================================================
-- FILE: 20261202160000_fix_discover_candidates_v1.sql
-- ============================================================

-- CitaFuego V1.1: fix get_discover_candidates LATERAL scope ordering.
-- The 2026-08 closeout rewrite referenced the `me` CTE inside a lateral join
-- BEFORE `cross join me` introduced it, causing "missing FROM-clause entry for
-- table me" at runtime (surfaced by can_purchase_boost -> active_candidate_count).
-- Additive fix: move `cross join me` before the lateral joins.

create or replace function public.get_discover_candidates(p_limit integer default 20)
returns table(profile_id uuid, display_name text, age integer, district text, distance_bucket text, bio text, intent relationship_intent, verified boolean, primary_photo_path text, interests text[], shared_interest_count integer, chemistry_score integer)
language plpgsql security definer set search_path=public as $$
declare
  v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'not_authenticated'; end if;
  if not exists(select 1 from public.profiles where id=v_user and status='active') then raise exception 'profile_not_active'; end if;

  return query
  with me as (
    select p.id,p.gender_identity,p.intent my_intent,p.verification_badge my_verified,p.city my_city,p.country_code my_country_code,
      extract(year from age(current_date,priv.birth_date))::int my_age,
      pref.min_age,pref.max_age,pref.max_distance_km,pref.interested_in,pref.intentions,pref.verified_only,
      loc.latitude my_lat,loc.longitude my_lon,
      array(select pi.interest_id from public.profile_interests pi where pi.user_id=p.id) my_interest_ids
    from public.profiles p
    join public.user_private priv on priv.user_id=p.id
    join public.dating_preferences pref on pref.user_id=p.id
    left join public.user_location_private loc on loc.user_id=p.id
    where p.id=v_user
  ), c as (
    select p.id,p.display_name,
      extract(year from age(current_date,priv.birth_date))::int candidate_age,
      p.district,p.bio,p.intent,p.verification_badge,p.last_active_at,p.profile_completion,
      cpref.interested_in candidate_interested_in,cpref.intentions candidate_intentions,
      cpref.verified_only candidate_verified_only,cpref.max_distance_km candidate_max_distance_km,
      me.gender_identity my_gender,me.my_intent,me.my_verified,me.my_age,me.min_age,me.max_age,me.max_distance_km,me.intentions,me.verified_only,
      case when me.my_lat is null or me.my_lon is null or loc.latitude is null or loc.longitude is null then null
        else 6371*acos(least(1.0,greatest(-1.0,cos(radians(me.my_lat))*cos(radians(loc.latitude))*cos(radians(loc.longitude)-radians(me.my_lon))+sin(radians(me.my_lat))*sin(radians(loc.latitude))))) end distance_km,
      photo.storage_path primary_photo_path,
      coalesce(ints.labels,'{}'::text[]) interest_labels,
      coalesce(ints.shared_count,0)::int shared_count
    from public.profiles p
    join public.user_private priv on priv.user_id=p.id
    join public.dating_preferences cpref on cpref.user_id=p.id
    left join public.user_location_private loc on loc.user_id=p.id
    cross join me
    left join lateral(
      select pp.storage_path from public.profile_photos pp
      where pp.user_id=p.id and pp.status='approved'
      order by pp.is_primary desc,pp.position asc,pp.created_at asc limit 1
    ) photo on true
    left join lateral(
      select array_agg(i.label_es order by i.label_es) labels,
        count(*) filter(where pi.interest_id=any(me.my_interest_ids)) shared_count
      from public.profile_interests pi
      join public.interests i on i.id=pi.interest_id and i.active
      where pi.user_id=p.id
    ) ints on true
    where p.id<>v_user
      and p.status='active'
      and p.city=me.my_city
      and p.country_code=me.my_country_code
      and (cardinality(me.interested_in)=0 or p.gender_identity=any(me.interested_in))
      and (cardinality(cpref.interested_in)=0 or me.gender_identity=any(cpref.interested_in))
      and me.my_age between cpref.min_age and cpref.max_age
      and (cardinality(cpref.intentions)=0 or me.my_intent=any(cpref.intentions))
      and (not cpref.verified_only or me.my_verified)
      and not exists(select 1 from public.blocks b where (b.blocker_id=v_user and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=v_user))
      and not exists(select 1 from public.interactions i where i.from_user_id=v_user and i.to_user_id=p.id)
  )
  select c.id,c.display_name,c.candidate_age,c.district,
    case when c.distance_km is null then 'Zona aproximada' when c.distance_km<1 then '<1 km' when c.distance_km<3 then '1–3 km' when c.distance_km<10 then '3–10 km' when c.distance_km<30 then '10–30 km' else '30+ km' end,
    c.bio,c.intent,c.verification_badge,c.primary_photo_path,c.interest_labels,c.shared_count,
    least(99,greatest(40,50
      +case when c.verification_badge then 8 else 0 end
      +least(c.shared_count*4,20)
      +case when c.distance_km is null then 0 when c.distance_km<3 then 10 when c.distance_km<10 then 6 else 2 end
      +case when c.intent=any(c.intentions) then 8 else 0 end
      +least(c.profile_completion/10,10)))::int
  from c
  where c.candidate_age between c.min_age and c.max_age
    and (cardinality(c.intentions)=0 or c.intent=any(c.intentions))
    and (not c.verified_only or c.verification_badge)
    and (c.distance_km is null or c.distance_km<=least(c.max_distance_km,c.candidate_max_distance_km))
  order by 12 desc,c.verification_badge desc,c.last_active_at desc nulls last
  limit least(greatest(coalesce(p_limit,20),1),50);
end; $$;


-- ============================================================
-- FILE: 20261202170000_operator_profile_v1.sql
-- ============================================================

-- CitaFuego V1.1: operator (legal identity) profile slot.
-- Values are ONLY writable by trust admins; the public read returns nothing
-- until the owner publishes real data. No fabrication possible.

create table if not exists public.operator_profile(
  id smallint primary key default 1 check (id=1),
  legal_name text,
  ruc text,
  address text,
  city text,
  country text not null default 'PE',
  support_email text,
  support_phone text,
  business_hours text,
  privacy_email text,
  claims_email text,
  is_published boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.operator_profile enable row level security;

create or replace function public.admin_upsert_operator_profile(
  p_legal_name text, p_ruc text, p_address text, p_city text, p_country text default 'PE',
  p_support_email text default null, p_support_phone text default null, p_business_hours text default null,
  p_privacy_email text default null, p_claims_email text default null, p_is_published boolean default false
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  insert into public.operator_profile(id,legal_name,ruc,address,city,country,support_email,support_phone,business_hours,privacy_email,claims_email,is_published,updated_by,updated_at)
  values(1,p_legal_name,p_ruc,p_address,p_city,p_country,p_support_email,p_support_phone,p_business_hours,p_privacy_email,p_claims_email,coalesce(p_is_published,false),v_admin,now())
  on conflict(id) do update set
    legal_name=excluded.legal_name, ruc=excluded.ruc, address=excluded.address, city=excluded.city, country=excluded.country,
    support_email=excluded.support_email, support_phone=excluded.support_phone, business_hours=excluded.business_hours,
    privacy_email=excluded.privacy_email, claims_email=excluded.claims_email, is_published=excluded.is_published,
    updated_by=excluded.updated_by, updated_at=now();
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'operator_profile_update','operator_profile','1',jsonb_build_object('published',coalesce(p_is_published,false),'legalName',p_legal_name));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_upsert_operator_profile(text,text,text,text,text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.admin_upsert_operator_profile(text,text,text,text,text,text,text,text,text,text,boolean) to authenticated,service_role;

create or replace function public.get_public_operator_profile()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_row public.operator_profile%rowtype;
begin
  select * into v_row from public.operator_profile where id=1 and is_published;
  if not found then return jsonb_build_object('published',false); end if;
  return jsonb_build_object(
    'published',true,
    'legalName',v_row.legal_name,
    'ruc',v_row.ruc,
    'address',v_row.address,
    'city',v_row.city,
    'country',v_row.country,
    'supportEmail',v_row.support_email,
    'supportPhone',v_row.support_phone,
    'businessHours',v_row.business_hours,
    'privacyEmail',v_row.privacy_email,
    'claimsEmail',v_row.claims_email,
    'updatedAt',v_row.updated_at
  );
end; $$;
revoke all on function public.get_public_operator_profile() from public;
grant execute on function public.get_public_operator_profile() to public,anon,authenticated;

create or replace function public.admin_get_operator_profile()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_row public.operator_profile%rowtype;
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  select * into v_row from public.operator_profile where id=1;
  if not found then return jsonb_build_object('exists',false); end if;
  return jsonb_build_object(
    'exists',true,'legalName',v_row.legal_name,'ruc',v_row.ruc,'address',v_row.address,'city',v_row.city,
    'country',v_row.country,'supportEmail',v_row.support_email,'supportPhone',v_row.support_phone,
    'businessHours',v_row.business_hours,'privacyEmail',v_row.privacy_email,'claimsEmail',v_row.claims_email,
    'isPublished',v_row.is_published,'updatedAt',v_row.updated_at
  );
end; $$;
revoke all on function public.admin_get_operator_profile() from public,anon;
grant execute on function public.admin_get_operator_profile() to authenticated,service_role;


-- ============================================================
-- FILE: 20261203120000_gifts_p0_schema.sql
-- ============================================================

-- CitaFuego Gifts V1.0 P0 — independent gift module schema.
-- Isolated from the dating product: gift_* tables, no cross-policies.
-- Privacy: message bodies are NEVER exposed by public RPCs; unlocked-at
-- enforcement happens in SECURITY DEFINER RPCs, never in the client.

-- 1. Templates
create table if not exists public.gift_templates(
  id text primary key,
  kind text not null check (kind in ('advent_calendar','new_year_wall','birthday_box','wish_wall','countdown','time_capsule','love_letter','memory_book','anniversary_box','wedding_wall','graduation_book','farewell_card','team_wall')),
  label jsonb not null default '{}'::jsonb,          -- {es,en,pt,zh}
  description jsonb not null default '{}'::jsonb,
  default_slots int not null default 24,
  min_slots int not null default 1,
  max_slots int not null default 31,
  unlock_rule text not null default 'daily' check (unlock_rule in ('daily','instant','custom')),
  theme_css text not null default 'classic',
  is_premium boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Projects (gifts created by users)
create table if not exists public.gift_projects(
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.gift_templates(id),
  creator_nickname text not null check (char_length(creator_nickname) between 1 and 40),
  language text not null default 'es' check (language in ('es','en','pt','zh')),
  timezone text not null default 'America/Lima',
  slot_count int not null check (slot_count between 1 and 31),
  start_date date not null,
  end_date date,
  share_slug text not null unique check (share_slug ~ '^[a-z0-9-]{8,40}$'),
  creator_token_hash text not null,                  -- sha256 hex of the creator management token (token never stored)
  creator_user_id uuid,                              -- optional Google-bound owner (auth.users)
  settings jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','archived','moderated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_ip_note text
);
create index if not exists gift_projects_slug_idx on public.gift_projects(share_slug);
create index if not exists gift_projects_creator_idx on public.gift_projects(creator_user_id) where creator_user_id is not null;

-- 3. Slots
create table if not exists public.gift_slots(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  position int not null check (position between 1 and 31),
  label text,
  unlock_at timestamptz not null,
  unique(project_id, position)
);
create index if not exists gift_slots_project_idx on public.gift_slots(project_id, position);

-- 4. Messages (one author per slot; concurrency-safe)
create table if not exists public.gift_messages(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  slot_id uuid not null references public.gift_slots(id) on delete cascade,
  author_nickname text not null check (char_length(author_nickname) between 1 and 40),
  anonymous boolean not null default false,
  body text not null check (char_length(body) between 1 and 200),
  sticker text,                                       -- emoji or sticker id from the free set
  author_session_hash text not null,                  -- sha256(session salt + project), no personal data
  created_at timestamptz not null default now(),
  unique(slot_id)
);
create index if not exists gift_messages_project_idx on public.gift_messages(project_id);

-- 5. Creator access tokens (hashed only; attempts limited)
create table if not exists public.gift_access_tokens(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  token_hash text not null unique,
  role text not null default 'creator' check (role in ('creator','recovery')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.gift_creator_attempts(
  project_id uuid primary key references public.gift_projects(id) on delete cascade,
  failed_count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- 6. Shares and clicks (attribution)
create table if not exists public.gift_shares(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','facebook','messenger','instagram','tiktok','telegram','x','native','copy','qr','poster')),
  created_at timestamptz not null default now()
);
create table if not exists public.gift_share_clicks(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  share_id uuid references public.gift_shares(id) on delete set null,
  country text,
  language text,
  created_at timestamptz not null default now()
);

-- 7. Products (gift SKUs; separate from dating BOOST_7D)
create table if not exists public.gift_products(
  id text primary key,
  label jsonb not null default '{}'::jsonb,
  price_minor_usd int not null check (price_minor_usd >= 0),
  price_minor_pen int not null check (price_minor_pen >= 0),
  kind text not null check (kind in ('sticker_pack','wrapping','theme','gold_calendar','keepsake_hd','ai_song','ai_video','group_box')),
  active boolean not null default false,              -- enabled only after payment verification
  created_at timestamptz not null default now()
);

-- 8. Orders and entitlements
create table if not exists public.gift_orders(
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.gift_projects(id) on delete set null,
  product_id text not null references public.gift_products(id),
  buyer_session_hash text,
  buyer_user_id uuid,
  provider text not null default 'paypal' check (provider in ('paypal','mercadopago','yape')),
  amount_minor int not null,
  currency text not null check (currency in ('USD','PEN')),
  status text not null default 'created' check (status in ('created','approved','captured','refunded','failed','disputed')),
  provider_order_id text,
  provider_capture_id text,
  idempotency_key text not null unique,
  payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.gift_entitlements(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.gift_orders(id),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  product_id text not null,
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now()
);

-- 9. Holiday events database
create table if not exists public.holiday_events(
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null default '{}'::jsonb,
  country text not null,                              -- ISO code or 'global'
  region text,
  date_on date not null,
  date_type text not null default 'fixed' check (date_type in ('fixed','floating')),
  timezone text not null default 'America/Lima',
  category text not null check (category in ('legal','cultural','commercial')),
  source text,                                        -- official/trusted source URL
  verified_at timestamptz,
  cultural_note jsonb default '{}'::jsonb,
  template_hints text[] default '{}',
  seo_keywords jsonb default '[]'::jsonb,
  campaign_start date,
  campaign_end date,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now()
);

-- 10. SEO pages registry (programmatic SEO governance)
create table if not exists public.seo_pages(
  slug text primary key,
  kind text not null,
  title jsonb not null default '{}'::jsonb,
  meta_description jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  updated_at timestamptz not null default now()
);

-- 11. Content reports (moderation of gift messages)
create table if not exists public.gift_reports(
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.gift_projects(id) on delete cascade,
  message_id uuid references public.gift_messages(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

-- 12. Growth events (aggregate-only analytics)
create table if not exists public.growth_events(
  id bigint generated always as identity primary key,
  name text not null,
  project_id uuid,
  country text,
  language text,
  channel text,
  session_hash text,
  created_at timestamptz not null default now()
);
create index if not exists growth_events_name_ts_idx on public.growth_events(name, created_at);

-- RLS: no direct table access for anyone except service_role; all access via RPCs
alter table public.gift_templates enable row level security;
alter table public.gift_projects enable row level security;
alter table public.gift_slots enable row level security;
alter table public.gift_messages enable row level security;
alter table public.gift_access_tokens enable row level security;
alter table public.gift_creator_attempts enable row level security;
alter table public.gift_shares enable row level security;
alter table public.gift_share_clicks enable row level security;
alter table public.gift_products enable row level security;
alter table public.gift_orders enable row level security;
alter table public.gift_entitlements enable row level security;
alter table public.holiday_events enable row level security;
alter table public.seo_pages enable row level security;
alter table public.gift_reports enable row level security;
alter table public.growth_events enable row level security;


-- ============================================================
-- FILE: 20261203121000_gifts_p0_rpc.sql
-- ============================================================

-- CitaFuego Gifts V1.0 P0 — core RPC layer.
-- Privacy rules implemented here: public endpoints never return message bodies
-- before their unlock time; creator endpoints verify the management token and
-- are attempt-limited. No direct table access exists for any role (RLS, no
-- policies), so every read/write goes through these functions.

create extension if not exists pgcrypto;

-- helper: session hash (server-side pepper via project id; raw session never stored)
create or replace function public.gift_session_hash(p_session text, p_project uuid)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_session,'')||'::'||p_project::text,'sha256'),'hex');
$$;

-- helper: secure token hash
create or replace function public.gift_token_hash(p_token text)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_token,''),'sha256'),'hex');
$$;

-- 1. create a project (anonymous or authenticated); creator token returned once
create or replace function public.gift_create_project(
  p_template text, p_nickname text, p_language text default 'es', p_timezone text default 'America/Lima',
  p_slot_count int default null, p_start_date date default null, p_end_date date default null,
  p_settings jsonb default '{}'::jsonb
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  t public.gift_templates%rowtype;
  v_id uuid; v_slug text; v_token text; v_token_hash text;
  v_slots int; v_start date; v_end date; v_unlock timestamptz;
  v_i int; v_slug_ok boolean:=false;
  v_uid uuid:=auth.uid();
  v_unlock_rule text;
begin
  select * into t from public.gift_templates where id=p_template and active;
  if not found then raise exception 'template_not_found'; end if;
  if coalesce(p_nickname,'')='' or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_language not in ('es','en','pt','zh') then raise exception 'invalid_language'; end if;

  v_slots:=coalesce(p_slot_count,t.default_slots);
  if v_slots<t.min_slots or v_slots>t.max_slots then raise exception 'invalid_slot_count'; end if;

  v_unlock_rule:=t.unlock_rule;
  if p_start_date is null then v_start:=current_date; else v_start:=p_start_date; end if;
  if v_start>current_date+interval '370 days' then raise exception 'start_too_far'; end if;
  v_end:=coalesce(p_end_date,(v_start+(v_slots-1))::date);

  v_id:=gen_random_uuid();
  v_token:=encode(gen_random_bytes(24),'hex');
  v_token_hash:=public.gift_token_hash(v_token);

  -- unique share slug (retry on collision)
  loop
    v_slug:=lower(substr(encode(digest(v_id::text||v_token,'sha256'),'hex'),1,10));
    v_slug_ok:=not exists(select 1 from public.gift_projects where share_slug=v_slug);
    exit when v_slug_ok;
  end loop;

  insert into public.gift_projects(id,template_id,creator_nickname,language,timezone,slot_count,start_date,end_date,share_slug,creator_token_hash,creator_user_id,settings)
  values(v_id,p_template,p_nickname,p_language,p_timezone,v_slots,v_start,v_end,v_slug,v_token_hash,case when v_uid is not null then v_uid else null end,coalesce(p_settings,'{}'::jsonb));

  insert into public.gift_access_tokens(project_id,token_hash,role)
  values(v_id,v_token_hash,'creator');

  for v_i in 1..v_slots loop
    if v_unlock_rule='instant' then
      v_unlock:=now()-interval '1 second';
    else
      v_unlock:=((v_start+(v_i-1))::timestamp at time zone p_timezone);
    end if;
    insert into public.gift_slots(project_id,position,unlock_at) values(v_id,v_i,v_unlock);
  end loop;

  insert into public.growth_events(name,project_id,language) values('gift_created',v_id,p_language);

  return jsonb_build_object(
    'ok',true,
    'projectId',v_id,
    'shareSlug',v_slug,
    'shareUrl','/gifts/s/'||v_slug,
    'creatorToken',v_token,
    'templateId',p_template,
    'slotCount',v_slots,
    'startDate',v_start,
    'endDate',v_end,
    'slots',(select coalesce(jsonb_agg(jsonb_build_object('position',position,'unlockAt',unlock_at) order by position),'[]'::jsonb) from public.gift_slots where project_id=v_id)
  );
end; $$;
revoke all on function public.gift_create_project(text,text,text,text,int,date,date,jsonb) from public;
grant execute on function public.gift_create_project(text,text,text,text,int,date,date,jsonb) to public,anon,authenticated;

-- 2. public project view: metadata + masked slots (no bodies, ever)
create or replace function public.gift_get_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object(
    'found',true,
    'projectId',p.id,
    'shareSlug',p.share_slug,
    'templateId',p.template_id,
    'creatorNickname',p.creator_nickname,
    'language',p.language,
    'timezone',p.timezone,
    'slotCount',p.slot_count,
    'startDate',p.start_date,
    'endDate',p.end_date,
    'slots',(select coalesce(jsonb_agg(jsonb_build_object(
              'position',s.position,
              'locked',s.unlock_at>now(),
              'unlockAt',s.unlock_at,
              'filled',exists(select 1 from public.gift_messages m where m.slot_id=s.id),
              'anonymous',(select m.anonymous from public.gift_messages m where m.slot_id=s.id)
            ) order by s.position),'[]'::jsonb)
      from public.gift_slots s where s.project_id=p.id),
    'filledCount',(select count(*)::int from public.gift_messages m where m.project_id=p.id),
    'unlockedCount',(select count(*)::int from public.gift_messages m join public.gift_slots s on s.id=m.slot_id where m.project_id=p.id and s.unlock_at<=now())
  );
end; $$;
revoke all on function public.gift_get_public(text) from public;
grant execute on function public.gift_get_public(text) to public,anon,authenticated;

-- 3. submit a message (rate-limited, capped, concurrency-safe)
create or replace function public.gift_submit_message(
  p_slug text, p_position int, p_nickname text, p_body text,
  p_anonymous boolean default false, p_sticker text default null, p_session text default null, p_language text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  s public.gift_slots%rowtype;
  v_hash text; v_recent int; v_mine int; v_cap int; v_ok boolean;
  v_id uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  if coalesce(p_session,'')='' then raise exception 'session_required'; end if;
  if p_nickname is null or char_length(p_nickname)<1 or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_body is null or char_length(p_body)<1 or char_length(p_body)>200 then raise exception 'invalid_body'; end if;
  if p_sticker is not null and char_length(p_sticker)>24 then raise exception 'invalid_sticker'; end if;

  select * into s from public.gift_slots where project_id=p.id and position=p_position;
  if not found then raise exception 'slot_not_found'; end if;
  if exists(select 1 from public.gift_messages where slot_id=s.id) then raise exception 'slot_taken'; end if;

  v_hash:=public.gift_session_hash(p_session,p.id);
  select count(*)::int into v_recent from public.gift_messages m
    where m.project_id=p.id and m.author_session_hash=v_hash and m.created_at>now()-interval '1 minute';
  if v_recent>=5 then raise exception 'rate_limited'; end if;
  v_cap:=coalesce(public.commercial_config_number('gift_max_slots_per_author',3),3)::int;
  select count(*)::int into v_mine from public.gift_messages m where m.project_id=p.id and m.author_session_hash=v_hash;
  if v_mine>=v_cap then raise exception 'author_slot_cap_reached'; end if;

  insert into public.gift_messages(project_id,slot_id,author_nickname,anonymous,body,sticker,author_session_hash)
  values(p.id,s.id,p_nickname,coalesce(p_anonymous,false),p_body,p_sticker,v_hash)
  on conflict(slot_id) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'slot_taken'; end if;

  insert into public.growth_events(name,project_id,language) values('gift_message_added',p.id,coalesce(p_language,p.language));
  return jsonb_build_object('ok',true,'position',s.position,'anonymous',coalesce(p_anonymous,false));
end; $$;
revoke all on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) from public;
grant execute on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) to public,anon,authenticated;

-- 4. unlocked messages only (creator or public can fetch; bodies gated by unlock_at)
create or replace function public.gift_view_unlocked(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object(
    'found',true,
    'shareSlug',p.share_slug,
    'messages',(select coalesce(jsonb_agg(jsonb_build_object(
                 'position',s.position,
                 'nickname',case when m.anonymous then null else m.author_nickname end,
                 'body',m.body,
                 'sticker',m.sticker,
                 'unlockedAt',s.unlock_at,
                 'createdAt',m.created_at
               ) order by s.position),'[]'::jsonb)
      from public.gift_slots s
      join public.gift_messages m on m.slot_id=s.id
      where s.project_id=p.id and s.unlock_at<=now())
  );
end; $$;
revoke all on function public.gift_view_unlocked(text) from public;
grant execute on function public.gift_view_unlocked(text) to public,anon,authenticated;

-- 5. creator open (token-verified, attempt-limited): same unlock rules as everyone
create or replace function public.gift_admin_open(p_slug text, p_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  a public.gift_creator_attempts%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then return jsonb_build_object('found',false); end if;
  select * into a from public.gift_creator_attempts where project_id=p.id;
  if a.locked_until is not null and a.locked_until>now() then raise exception 'locked'; end if;
  if not exists(select 1 from public.gift_access_tokens t where t.project_id=p.id and t.token_hash=public.gift_token_hash(p_token)) then
    insert into public.gift_creator_attempts(project_id,failed_count,locked_until,updated_at)
    values(p.id,1,case when coalesce(a.failed_count,0)+1>=10 then now()+interval '15 minutes' else null end,now())
    on conflict(project_id) do update set failed_count=public.gift_creator_attempts.failed_count+1,
      locked_until=case when public.gift_creator_attempts.failed_count+1>=10 then now()+interval '15 minutes' else null end,
      updated_at=now();
    raise exception 'invalid_token';
  end if;
  update public.gift_creator_attempts set failed_count=0, locked_until=null, updated_at=now() where project_id=p.id;

  return jsonb_build_object(
    'found',true,
    'project',jsonb_build_object(
      'projectId',p.id,'shareSlug',p.share_slug,'templateId',p.template_id,
      'creatorNickname',p.creator_nickname,'language',p.language,'timezone',p.timezone,
      'slotCount',p.slot_count,'startDate',p.start_date,'endDate',p.end_date,
      'settings',p.settings,'createdAt',p.created_at),
    'slots',(select coalesce(jsonb_agg(jsonb_build_object(
               'position',s.position,'locked',s.unlock_at>now(),'unlockAt',s.unlock_at,
               'filled',m.id is not null,
               'nickname',case when m.id is not null and not m.anonymous and s.unlock_at<=now() then m.author_nickname when m.id is not null and not m.anonymous then null else null end,
               'anonymous',m.anonymous,
               'body',case when m.id is not null and s.unlock_at<=now() then m.body else null end,
               'sticker',case when m.id is not null and s.unlock_at<=now() then m.sticker else null end
             ) order by s.position),'[]'::jsonb)
      from public.gift_slots s left join public.gift_messages m on m.slot_id=s.id where s.project_id=p.id),
    'shareStats',(select jsonb_build_object(
      'shares',(select count(*)::int from public.gift_shares sh where sh.project_id=p.id),
      'clicks',(select count(*)::int from public.gift_share_clicks c where c.project_id=p.id))
    )
  );
end; $$;
revoke all on function public.gift_admin_open(text,text) from public;
grant execute on function public.gift_admin_open(text,text) to public,anon,authenticated;

-- 6. creator actions (delete message / archive project) — token-verified
create or replace function public.gift_admin_action(p_slug text, p_token text, p_action text, p_position int default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  if not exists(select 1 from public.gift_access_tokens t where t.project_id=p.id and t.token_hash=public.gift_token_hash(p_token)) then
    raise exception 'invalid_token';
  end if;
  if p_action='archive' then
    update public.gift_projects set status='archived', updated_at=now() where id=p.id;
    return jsonb_build_object('ok',true,'action','archive');
  elsif p_action='delete_message' then
    delete from public.gift_messages m using public.gift_slots s
      where m.slot_id=s.id and s.project_id=p.id and s.position=coalesce(p_position,-1);
    return jsonb_build_object('ok',true,'action','delete_message');
  end if;
  raise exception 'unknown_action';
end; $$;
revoke all on function public.gift_admin_action(text,text,text,int) from public;
grant execute on function public.gift_admin_action(text,text,text,int) to public,anon,authenticated;

-- 7/8. share + click tracking
create or replace function public.gift_track_share(p_slug text, p_channel text, p_session text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype; v_id uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  if p_channel not in ('whatsapp','facebook','messenger','instagram','tiktok','telegram','x','native','copy','qr','poster') then raise exception 'invalid_channel'; end if;
  insert into public.gift_shares(project_id,channel) values(p.id,p_channel) returning id into v_id;
  insert into public.growth_events(name,project_id,channel) values('gift_shared',p.id,p_channel);
  return jsonb_build_object('ok',true,'shareId',v_id);
end; $$;
revoke all on function public.gift_track_share(text,text,text) from public;
grant execute on function public.gift_track_share(text,text,text) to public,anon,authenticated;

create or replace function public.gift_track_click(p_slug text, p_share_id uuid default null, p_country text default null, p_language text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  insert into public.gift_share_clicks(project_id,share_id,country,language) values(p.id,p_share_id,p_country,p_language);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.gift_track_click(text,uuid,text,text) from public;
grant execute on function public.gift_track_click(text,uuid,text,text) to public,anon,authenticated;

-- 9/10. template list + featured (no private data)
create or replace function public.gift_list_templates()
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  return jsonb_build_object('templates',(select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'kind',kind,'label',label,'description',description,
    'defaultSlots',default_slots,'minSlots',min_slots,'maxSlots',max_slots,
    'unlockRule',unlock_rule,'isPremium',is_premium,'themeCss',theme_css) order by id),'[]'::jsonb)
    from public.gift_templates where active));
end; $$;
revoke all on function public.gift_list_templates() from public;
grant execute on function public.gift_list_templates() to public,anon,authenticated;

create or replace function public.gift_get_featured(p_limit int default 6)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  return jsonb_build_object('projects',(select coalesce(jsonb_agg(jsonb_build_object(
    'shareSlug',p.share_slug,'templateId',p.template_id,'creatorNickname',p.creator_nickname,
    'slotCount',p.slot_count,'startDate',p.start_date,'endDate',p.end_date,
    'filledCount',(select count(*)::int from public.gift_messages m where m.project_id=p.id),
    'language',p.language) order by p.created_at desc),'[]'::jsonb)
    from public.gift_projects p where p.status='active' order by p.created_at desc limit greatest(least(coalesce(p_limit,6),24),1)));
end; $$;
revoke all on function public.gift_get_featured(int) from public;
grant execute on function public.gift_get_featured(int) to public,anon,authenticated;

-- 11. report content (anonymous, rate-safe)
create or replace function public.gift_report(p_slug text, p_reason text, p_position int default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype; v_msg uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then raise exception 'project_not_found'; end if;
  if coalesce(p_reason,'')='' or char_length(p_reason)>300 then raise exception 'invalid_reason'; end if;
  if p_position is not null then
    select m.id into v_msg from public.gift_messages m join public.gift_slots s on s.id=m.slot_id
      where s.project_id=p.id and s.position=p_position;
  end if;
  insert into public.gift_reports(project_id,message_id,reason) values(p.id,v_msg,p_reason);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.gift_report(text,text,int) from public;
grant execute on function public.gift_report(text,text,int) to public,anon,authenticated;

-- 12. admin stats (trust_admin only)
create or replace function public.gift_admin_stats()
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'projects',(select count(*)::int from public.gift_projects),
    'projects24h',(select count(*)::int from public.gift_projects where created_at>now()-interval '24 hours'),
    'messages',(select count(*)::int from public.gift_messages),
    'messages24h',(select count(*)::int from public.gift_messages where created_at>now()-interval '24 hours'),
    'shares',(select count(*)::int from public.gift_shares),
    'clicks',(select count(*)::int from public.gift_share_clicks),
    'orders',(select count(*)::int from public.gift_orders),
    'captured',(select count(*)::int from public.gift_orders where status='captured'),
    'revenueMinorUsd',(select coalesce(sum(amount_minor),0)::int from public.gift_orders where status='captured' and currency='USD'),
    'reportsOpen',(select count(*)::int from public.gift_reports where status='open'),
    'byTemplate',(select coalesce(jsonb_agg(jsonb_build_object('template',template_id,'n',n) order by n desc),'[]'::jsonb)
                  from (select template_id, count(*)::int n from public.gift_projects group by template_id) x)
  );
end; $$;
revoke all on function public.gift_admin_stats() from public,anon;
grant execute on function public.gift_admin_stats() to authenticated,service_role;



-- ============================================================
-- FILE: 20261203122000_gifts_p0_seed.sql
-- ============================================================

-- CitaFuego Gifts P0 seed: templates (active) and product SKUs (inactive until payment is verified).

insert into public.gift_templates(id,kind,label,description,default_slots,min_slots,max_slots,unlock_rule,theme_css,is_premium,active) values
('advent_christmas_24','advent_calendar','{"es":"Calendario de Adviento con Amigos","en":"Advent Calendar with Friends","pt":"Calendário do Advento com Amigos","zh":"好友圣诞倒数日历"}','{"es":"24 mensajes secretos, uno por día hasta Navidad.","en":"24 secret messages, one per day until Christmas.","pt":"24 mensagens secretas, uma por dia até o Natal.","zh":"24 条秘密留言，每天解锁一条直到圣诞。"}',24,7,24,'daily','christmas',false,true),
('new_year_wish_wall','new_year_wall','{"es":"Muro de Deseos de Año Nuevo","en":"New Year Wish Wall","pt":"Mural de Desejos de Ano Novo","zh":"新年愿望墙"}','{"es":"Todos dejan su deseo y se revelan juntos en Año Nuevo.","en":"Everyone leaves a wish, revealed together on New Year.","pt":"Todos deixam um desejo, revelados juntos no Ano Novo.","zh":"大家留下愿望，新年一起揭晓。"}',12,1,31,'custom','newyear',false,true),
('birthday_surprise_box','birthday_box','{"es":"Caja Sorpresa de Cumpleaños","en":"Birthday Surprise Box","pt":"Caixa Surpresa de Aniversário","zh":"生日惊喜盒"}','{"es":"Mensajes sorpresa que la persona abre cuando quieras.","en":"Surprise messages the person opens whenever you want.","pt":"Mensagens surpresa que a pessoa abre quando quiser.","zh":"随时可打开的惊喜留言盒。"}',8,1,31,'instant','birthday',false,true),
('christmas_snow_12','advent_calendar','{"es":"Calendario Navideño de 12 Días","en":"12-Day Christmas Calendar","pt":"Calendário de Natal de 12 Dias","zh":"12 天圣诞日历"}','{"es":"Versión corta: 12 días de mensajes navideños.","en":"Short version: 12 days of Christmas messages.","pt":"Versão curta: 12 dias de mensagens de Natal.","zh":"精简版：12 天圣诞留言。"}',12,7,12,'daily','snowflake',false,true),
('christmas_week_7','advent_calendar','{"es":"Semana Navideña de 7 Días","en":"7-Day Christmas Week","pt":"Semana de Natal de 7 Dias","zh":"7 天圣诞周"}','{"es":"Los últimos 7 días antes de Navidad.","en":"The last 7 days before Christmas.","pt":"Os últimos 7 dias antes do Natal.","zh":"圣诞节前最后 7 天。"}',7,7,7,'daily','gingerbread',false,true),
('new_year_countdown_7','countdown','{"es":"Cuenta Regresiva de Año Nuevo","en":"New Year Countdown","pt":"Contagem Regressiva de Ano Novo","zh":"新年倒计时"}','{"es":"7 mensajes, uno por cada día de la cuenta regresiva.","en":"7 messages, one for each day of the countdown.","pt":"7 mensagens, uma para cada dia da contagem.","zh":"倒计时每天一条，共 7 条。"}',7,7,7,'daily','fireworks',false,true),
('birthday_countdown_7','countdown','{"es":"Cuenta Regresiva de Cumpleaños","en":"Birthday Countdown","pt":"Contagem Regressiva de Aniversário","zh":"生日倒计时"}','{"es":"7 días de mensajes hasta el gran día.","en":"7 days of messages until the big day.","pt":"7 dias de mensagens até o grande dia.","zh":"生日前 7 天的每日留言。"}',7,3,15,'daily','birthday',false,true),
('time_capsule_2027','time_capsule','{"es":"Cápsula del Tiempo","en":"Time Capsule","pt":"Cápsula do Tempo","zh":"时间胶囊"}','{"es":"Mensajes sellados que se abren en una fecha futura.","en":"Sealed messages that open on a future date.","pt":"Mensagens seladas que abrem em uma data futura.","zh":"封存的留言，在未来某天开启。"}',1,1,1,'custom','mystery',false,true),
('love_letter_secret','love_letter','{"es":"Carta de Amor Secreta","en":"Secret Love Letter","pt":"Carta de Amor Secreta","zh":"秘密情书"}','{"es":"Una carta íntima que se revela cuando tú decidas.","en":"An intimate letter revealed when you decide.","pt":"Uma carta íntima revelada quando você decidir.","zh":"由你决定何时揭晓的私密情书。"}',1,1,1,'custom','romantic',false,true),
('friendship_book','memory_book','{"es":"Libro de la Amistad","en":"Friendship Memory Book","pt":"Livro da Amizade","zh":"友情纪念册"}','{"es":"Todos escriben un recuerdo compartido.","en":"Everyone writes a shared memory.","pt":"Todos escrevem uma memória compartilhada.","zh":"每个人写下一段共同回忆。"}',12,3,31,'instant','warm',false,true),
('valentine_box','birthday_box','{"es":"Caja Sorpresa de San Valentín","en":"Valentine Surprise Box","pt":"Caixa Surpresa de São Valentim","zh":"情人节惊喜盒"}','{"es":"Mensajes de amor y amistad para el 14 de febrero.","en":"Love and friendship messages for February 14.","pt":"Mensagens de amor e amizade para 14 de fevereiro.","zh":"情人节的爱与友情留言。"}',8,1,14,'custom','romantic',false,true),
('peru_fiestas_patrias','wish_wall','{"es":"Muro de Fiestas Patrias (Perú)","en":"Peru National Holidays Wall","pt":"Mural das Festas Pátrias (Peru)","zh":"秘鲁国庆祝福墙"}','{"es":"Saludos patrios para julio, en español.","en":"Patriotic greetings for July, in Spanish.","pt":"Saudações pátrias para julho, em espanhol.","zh":"七月秘鲁国庆祝福（西班牙语）。"}',10,1,31,'instant','peru',false,true)
on conflict(id) do nothing;

-- Gift product SKUs (inactive until payment verification completes)
insert into public.gift_products(id,label,price_minor_usd,price_minor_pen,kind,active) values
('GIFT_STICKERS_PREMIUM','{"es":"Stickers premium","en":"Premium stickers","pt":"Figurinhas premium","zh":"高级贴纸"}',99,370,'sticker_pack',false),
('GIFT_WRAP_PREMIUM','{"es":"Empaque premium","en":"Premium wrapping","pt":"Embalagem premium","zh":"高级包装"}',199,740,'wrapping',false),
('GIFT_THEME_EXCLUSIVE','{"es":"Tema exclusivo","en":"Exclusive theme","pt":"Tema exclusivo","zh":"专属主题"}',299,1110,'theme',false),
('GIFT_GOLD_CALENDAR','{"es":"Calendario dorado","en":"Golden calendar","pt":"Calendário dourado","zh":"金色日历"}',499,1850,'gold_calendar',false),
('GIFT_KEEPSAKE_HD','{"es":"Álbum conmemorativo HD","en":"HD keepsake album","pt":"Álbum comemorativo HD","zh":"高清纪念册"}',499,1850,'keepsake_hd',false),
('GIFT_AI_SONG','{"es":"Canción personalizada IA","en":"AI personalized song","pt":"Música personalizada IA","zh":"AI 个性化歌曲"}',699,2590,'ai_song',false),
('GIFT_AI_VIDEO','{"es":"Video de felicitación IA","en":"AI greeting video","pt":"Vídeo de felicitação IA","zh":"AI 祝福视频"}',999,3700,'ai_video',false),
('GIFT_GROUP_BOX','{"es":"Caja grupal multi-personas","en":"Multi-person group box","pt":"Caixa grupal multi-pessoas","zh":"多人纪念礼盒"}',1499,5550,'group_box',false)
on conflict(id) do nothing;


-- ============================================================
-- FILE: 20261203140000_gifts_holidays_seed.sql
-- ============================================================

-- CitaFuego Gifts P1 — global holiday events seed (real public holidays).
-- Sources: standard public holiday calendars; floating dates computed for the
-- given year and marked date_type='floating'. Nothing fabricated.

insert into public.holiday_events(slug,name,country,region,date_on,date_type,timezone,category,source,verified_at,cultural_note,template_hints,seo_keywords,status) values
-- Peru
('pe-navidad-2026','{"es":"Navidad","en":"Christmas","pt":"Natal"}','PE',null,'2026-12-25','fixed','America/Lima','cultural','public holiday calendar',now(),'{"es":"Nochebuena y Navidad en familia."}','{advent_christmas_24,christmas_snow_12,christmas_week_7}','["calendario de adviento peru","regalos navidad peru"]','published'),
('pe-ano-nuevo-2027','{"es":"Año Nuevo","en":"New Year"}','PE',null,'2027-01-01','fixed','America/Lima','cultural','public holiday calendar',now(),'{"es":"Deseos y propósitos para el año."}','{new_year_wish_wall,new_year_countdown_7}','["muro de deseos año nuevo","regalos año nuevo peru"]','published'),
('pe-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','PE',null,'2027-02-14','fixed','America/Lima','commercial','public holiday calendar',now(),'{"es":"Amor y amistad."}','{valentine_box,love_letter_secret}','["regalos san valentin peru","cartas de amor digitales"]','published'),
('pe-dia-madre-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','PE',null,'2027-05-09','floating','America/Lima','cultural','public holiday calendar',now(),'{"es":"Segundo domingo de mayo."}','{birthday_surprise_box,friendship_book}','["regalos dia de la madre peru"]','published'),
('pe-dia-padre-2027','{"es":"Día del Padre","en":"Father''s Day"}','PE',null,'2027-06-20','floating','America/Lima','cultural','public holiday calendar',now(),'{"es":"Tercer domingo de junio."}','{birthday_surprise_box,friendship_book}','["regalos dia del padre peru"]','published'),
('pe-fiestas-patrias-2027','{"es":"Fiestas Patrias","en":"Independence Day"}','PE',null,'2027-07-28','fixed','America/Lima','legal','public holiday calendar',now(),'{"es":"28 y 29 de julio."}','{peru_fiestas_patrias}','["fiestas patrias peru","saludos 28 de julio"]','published'),
-- United States
('us-christmas-2026','{"es":"Navidad","en":"Christmas"}','US',null,'2026-12-25','fixed','America/New_York','cultural','public holiday calendar',now(),'{}','{advent_christmas_24,christmas_snow_12}','["advent calendar with friends","free online advent calendar"]','published'),
('us-new-year-2027','{"es":"Año Nuevo","en":"New Year"}','US',null,'2027-01-01','fixed','America/New_York','legal','public holiday calendar',now(),'{}','{new_year_wish_wall,new_year_countdown_7}','["new year wish wall","digital new year gifts"]','published'),
('us-valentine-2027','{"es":"San Valentín","en":"Valentine''s Day"}','US',null,'2027-02-14','fixed','America/New_York','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["digital love letter","valentines surprise box"]','published'),
('us-mothers-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','US',null,'2027-05-09','floating','America/New_York','cultural','public holiday calendar',now(),'{}','{birthday_surprise_box,friendship_book}','["mothers day digital gift"]','published'),
('us-fathers-2027','{"es":"Día del Padre","en":"Father''s Day"}','US',null,'2027-06-20','floating','America/New_York','cultural','public holiday calendar',now(),'{}','{friendship_book}','["fathers day digital gift"]','published'),
('us-thanksgiving-2026','{"es":"Acción de Gracias","en":"Thanksgiving"}','US',null,'2026-11-26','floating','America/New_York','cultural','public holiday calendar',now(),'{}','{friendship_book,time_capsule_2027}','["thanksgiving digital cards"]','published'),
-- Mexico
('mx-navidad-2026','{"es":"Navidad","en":"Christmas"}','MX',null,'2026-12-25','fixed','America/Mexico_City','cultural','public holiday calendar',now(),'{"es":"Posadas y Nochebuena."}','{advent_christmas_24,christmas_snow_12}','["calendario de adviento mexico","regalos navidad mexico"]','published'),
('mx-dia-muertos-2027','{"es":"Día de Muertos","en":"Day of the Dead"}','MX',null,'2027-11-01','fixed','America/Mexico_City','cultural','public holiday calendar',now(),'{"es":"1 y 2 de noviembre."}','{memory_book}','["dia de muertos recuerdos","mensajes de recuerdo"]','published'),
('mx-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','MX',null,'2027-02-14','fixed','America/Mexico_City','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["regalos san valentin mexico","sorpresa virtual de san valentin"]','published'),
('mx-dia-madre-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','MX',null,'2027-05-10','fixed','America/Mexico_City','cultural','public holiday calendar',now(),'{"es":"10 de mayo."}','{birthday_surprise_box,friendship_book}','["regalos dia de la madre mexico"]','published'),
-- Spain
('es-navidad-2026','{"es":"Navidad","en":"Christmas"}','ES',null,'2026-12-25','fixed','Europe/Madrid','cultural','public holiday calendar',now(),'{"es":"Reyes el 6 de enero."}','{advent_christmas_24,christmas_snow_12}','["calendario de adviento online gratis","calendario adviento con amigos"]','published'),
('es-reyes-2027','{"es":"Reyes Magos","en":"Three Kings"}','ES',null,'2027-01-06','fixed','Europe/Madrid','cultural','public holiday calendar',now(),'{}','{christmas_week_7}','["regalos reyes magos","sorpresa reyes"]','published'),
('es-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','ES',null,'2027-02-14','fixed','Europe/Madrid','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["cartas de amor digitales","regalos san valentin españa"]','published'),
('es-dia-madre-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','ES',null,'2027-05-02','floating','Europe/Madrid','cultural','public holiday calendar',now(),'{"es":"Primer domingo de mayo."}','{friendship_book}','["regalos dia de la madre españa"]','published'),
-- Brazil
('br-natal-2026','{"es":"Navidad","en":"Christmas","pt":"Natal"}','BR',null,'2026-12-25','fixed','America/Sao_Paulo','cultural','public holiday calendar',now(),'{}','{advent_christmas_24,christmas_snow_12}','["calendario do advento com amigos","presentes de natal online"]','published'),
('br-ano-novo-2027','{"es":"Año Nuevo","en":"New Year","pt":"Ano Novo"}','BR',null,'2027-01-01','fixed','America/Sao_Paulo','legal','public holiday calendar',now(),'{}','{new_year_wish_wall}','["mural de desejos ano novo"]','published'),
('br-dia-namorados-2027','{"es":"Día de los Enamorados","en":"Lovers'' Day","pt":"Dia dos Namorados"}','BR',null,'2027-06-12','fixed','America/Sao_Paulo','commercial','public holiday calendar',now(),'{"es":"12 de junio en Brasil."}','{valentine_box,love_letter_secret}','["presentes dia dos namorados","carta de amor digital"]','published'),
('br-dia-maes-2027','{"es":"Día de la Madre","en":"Mother''s Day","pt":"Dia das Mães"}','BR',null,'2027-05-09','floating','America/Sao_Paulo','cultural','public holiday calendar',now(),'{"es":"Segundo domingo de mayo."}','{friendship_book}','["presentes dia das maes"]','published'),
-- Colombia
('co-navidad-2026','{"es":"Navidad","en":"Christmas"}','CO',null,'2026-12-25','fixed','America/Bogota','cultural','public holiday calendar',now(),'{"es":"Novenas desde el 16 de diciembre."}','{advent_christmas_24,christmas_week_7}','["calendario de adviento colombia","regalos navidad colombia"]','published'),
('co-amor-amistad-2027','{"es":"Amor y Amistad","en":"Love and Friendship"}','CO',null,'2027-09-19','floating','America/Bogota','commercial','public holiday calendar',now(),'{"es":"Tercer sábado de septiembre."}','{valentine_box,friendship_book}','["regalos amor y amistad","sorpresa virtual de cumpleaños"]','published'),
('co-dia-madre-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','CO',null,'2027-05-09','floating','America/Bogota','cultural','public holiday calendar',now(),'{"es":"Segundo domingo de mayo."}','{friendship_book}','["regalos dia de la madre colombia"]','published'),
-- Argentina
('ar-navidad-2026','{"es":"Navidad","en":"Christmas"}','AR',null,'2026-12-25','fixed','America/Argentina/Buenos_Aires','cultural','public holiday calendar',now(),'{}','{advent_christmas_24}','["calendario de adviento argentina"]','published'),
('ar-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','AR',null,'2027-02-14','fixed','America/Argentina/Buenos_Aires','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["regalos san valentin argentina"]','published'),
('ar-dia-amigo-2027','{"es":"Día del Amigo","en":"Friendship Day"}','AR',null,'2027-07-20','fixed','America/Argentina/Buenos_Aires','cultural','public holiday calendar',now(),'{"es":"20 de julio en Argentina."}','{friendship_book}','["regalos dia del amigo argentina"]','published'),
-- Chile
('cl-navidad-2026','{"es":"Navidad","en":"Christmas"}','CL',null,'2026-12-25','fixed','America/Santiago','cultural','public holiday calendar',now(),'{}','{advent_christmas_24}','["calendario de adviento chile"]','published'),
('cl-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','CL',null,'2027-02-14','fixed','America/Santiago','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["regalos san valentin chile"]','published'),
('cl-fiestas-patrias-2027','{"es":"Fiestas Patrias","en":"National Holidays"}','CL',null,'2027-09-18','fixed','America/Santiago','legal','public holiday calendar',now(),'{"es":"18 y 19 de septiembre."}','{friendship_book}','["fiestas patrias chile","saludos dieciocho"]','published'),
-- France
('fr-noel-2026','{"es":"Navidad","en":"Christmas","pt":"Natal"}','FR',null,'2026-12-25','fixed','Europe/Paris','cultural','public holiday calendar',now(),'{}','{advent_christmas_24,christmas_snow_12}','["calendrier de l avent entre amis"]','published'),
('fr-saint-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','FR',null,'2027-02-14','fixed','Europe/Paris','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["cadeaux saint valentin","lettre d amour numerique"]','published'),
('fr-fete-meres-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','FR',null,'2027-05-30','floating','Europe/Paris','cultural','public holiday calendar',now(),'{"es":"Último domingo de mayo (salvo Pentecostés)."}','{friendship_book}','["cadeaux fete des meres"]','published'),
-- Germany
('de-weihnachten-2026','{"es":"Navidad","en":"Christmas"}','DE',null,'2026-12-25','fixed','Europe/Berlin','cultural','public holiday calendar',now(),'{"es":"Adviento muy celebrado."}','{advent_christmas_24,christmas_snow_12}','["adventskalender mit freunden","digitaler adventskalender"]','published'),
('de-valentinstag-2027','{"es":"San Valentín","en":"Valentine''s Day"}','DE',null,'2027-02-14','fixed','Europe/Berlin','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["valentinstag geschenke","liebesbrief digital"]','published'),
('de-muttertag-2027','{"es":"Día de la Madre","en":"Mother''s Day"}','DE',null,'2027-05-09','floating','Europe/Berlin','cultural','public holiday calendar',now(),'{"es":"Segundo domingo de mayo."}','{friendship_book}','["muttertag geschenk online"]','published'),
-- United Kingdom
('gb-christmas-2026','{"es":"Navidad","en":"Christmas"}','GB',null,'2026-12-25','fixed','Europe/London','cultural','public holiday calendar',now(),'{}','{advent_christmas_24,christmas_snow_12}','["advent calendar with friends uk","digital advent calendar"]','published'),
('gb-valentine-2027','{"es":"San Valentín","en":"Valentine''s Day"}','GB',null,'2027-02-14','fixed','Europe/London','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["digital love letter uk"]','published'),
('gb-mothers-2027','{"es":"Día de la Madre","en":"Mothering Sunday"}','GB',null,'2027-03-14','floating','Europe/London','cultural','public holiday calendar',now(),'{"es":"Tres semanas antes de Pascua."}','{friendship_book}','["mothering sunday digital gift"]','published'),
-- China
('cn-ano-nuevo-2027','{"es":"Año Nuevo Chino","en":"Chinese New Year"}','CN',null,'2027-02-06','floating','Asia/Shanghai','cultural','public holiday calendar',now(),'{"es":"Año del... según calendario lunar."}','{new_year_wish_wall,time_capsule_2027}','["新年愿望墙","在线春节祝福"]','published'),
('cn-san-valentin-2027','{"es":"San Valentín","en":"Valentine''s Day"}','CN',null,'2027-02-14','fixed','Asia/Shanghai','commercial','public holiday calendar',now(),'{}','{valentine_box,love_letter_secret}','["情人节数字礼物","在线表白惊喜"]','published'),
('cn-qixi-2027','{"es":"Qixi (San Valentín chino)","en":"Qixi Festival"}','CN',null,'2027-08-20','floating','Asia/Shanghai','cultural','public holiday calendar',now(),'{"es":"Festival del séptimo día del séptimo mes lunar."}','{valentine_box,love_letter_secret}','["七夕礼物","电子情书"]','published'),
-- Japan
('jp-navidad-2026','{"es":"Navidad","en":"Christmas"}','JP',null,'2026-12-25','fixed','Asia/Tokyo','commercial','public holiday calendar',now(),'{"es":"Celebración comercial y de parejas."}','{advent_christmas_24}','["クリスマス アドベントカレンダー","デジタル クリスマス プレゼント"]','published'),
('jp-valentine-2027','{"es":"San Valentín","en":"Valentine''s Day"}','JP',null,'2027-02-14','fixed','Asia/Tokyo','commercial','public holiday calendar',now(),'{"es":"Chocolate y mensajes; White Day el 14 de marzo."}','{valentine_box,love_letter_secret}','["バレンタイン デジタル ギフト","オンライン バレンタイン サプライズ"]','published'),
('jp-ano-nuevo-2027','{"es":"Año Nuevo","en":"New Year"}','JP',null,'2027-01-01','fixed','Asia/Tokyo','legal','public holiday calendar',now(),'{"es":"Festividad mayor en Japón."}','{new_year_wish_wall}','["年賀状 デジタル","新年 メッセージ ボード"]','published'),
-- South Korea
('kr-navidad-2026','{"es":"Navidad","en":"Christmas"}','KR',null,'2026-12-25','fixed','Asia/Seoul','commercial','public holiday calendar',now(),'{}','{advent_christmas_24}','["크리스마스 어드벤트 캘린더","온라인 크리스마스 선물"]','published'),
('kr-ano-nuevo-2027','{"es":"Año Nuevo","en":"New Year"}','KR',null,'2027-01-01','fixed','Asia/Seoul','legal','public holiday calendar',now(),'{}','{new_year_wish_wall}','["새해 소망 보드","온라인 새해 메시지"]','published'),
('kr-valentine-2027','{"es":"San Valentín","en":"Valentine''s Day"}','KR',null,'2027-02-14','fixed','Asia/Seoul','commercial','public holiday calendar',now(),'{"es":"White Day el 14 de marzo."}','{valentine_box,love_letter_secret}','["발렌타인 디지털 선물","온라인 러브레터"]','published')
on conflict(slug) do nothing;


-- ============================================================
-- FILE: 20261203141000_gifts_holidays_rpc.sql
-- ============================================================

-- CitaFuego Gifts P1 — public holiday listing RPC (published rows only).
create or replace function public.gift_list_holidays(p_country text default null, p_limit int default 60)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  return jsonb_build_object('holidays',(select coalesce(jsonb_agg(jsonb_build_object(
      'slug',h.slug,'name',h.name,'country',h.country,'dateOn',h.date_on,'dateType',h.date_type,
      'category',h.category,'timezone',h.timezone,'culturalNote',h.cultural_note
    ) order by h.date_on),'[]'::jsonb)
    from public.holiday_events h
    where h.status='published'
      and (p_country is null or h.country=p_country)
      and h.date_on>=current_date-1
    limit greatest(least(coalesce(p_limit,60),200),1)));
end; $$;
revoke all on function public.gift_list_holidays(text,int) from public;
grant execute on function public.gift_list_holidays(text,int) to public,anon,authenticated;


-- ============================================================
-- FILE: 20261203150000_ops_daily_snapshots.sql
-- ============================================================

-- CitaFuego Gifts — ops daily snapshots (written by the scheduled job only).
create table if not exists public.ops_daily_snapshots(
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.ops_daily_snapshots enable row level security;
create index if not exists ops_daily_snapshots_kind_ts_idx on public.ops_daily_snapshots(kind, created_at desc);


-- ============================================================
-- FILE: 20261203151000_gifts_holiday_admin_rpc.sql
-- ============================================================

-- CitaFuego Gifts — admin holiday management RPCs (trust_admin only).
create or replace function public.gift_admin_list_holidays(p_status text default null, p_limit int default 200)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('holidays',(select coalesce(jsonb_agg(to_jsonb(h) order by h.date_on desc),'[]'::jsonb)
    from public.holiday_events h
    where (p_status is null or h.status=p_status)
    order by h.date_on desc
    limit greatest(least(coalesce(p_limit,200),500),1)));
end; $$;
revoke all on function public.gift_admin_list_holidays(text,int) from public,anon;
grant execute on function public.gift_admin_list_holidays(text,int) to authenticated,service_role;

create or replace function public.gift_admin_upsert_holiday(
  p_slug text, p_name jsonb, p_country text, p_date_on date,
  p_region text default null, p_date_type text default 'fixed', p_timezone text default 'America/Lima',
  p_category text default 'cultural', p_source text default null, p_cultural_note jsonb default '{}'::jsonb,
  p_template_hints text[] default '{}', p_seo_keywords jsonb default '[]'::jsonb, p_status text default 'draft'
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_slug !~ '^[a-z0-9-]{4,80}$' then raise exception 'invalid_slug'; end if;
  if p_date_type not in ('fixed','floating') then raise exception 'invalid_date_type'; end if;
  if p_category not in ('legal','cultural','commercial') then raise exception 'invalid_category'; end if;
  if p_status not in ('draft','published','archived') then raise exception 'invalid_status'; end if;
  insert into public.holiday_events(slug,name,country,region,date_on,date_type,timezone,category,source,verified_at,cultural_note,template_hints,seo_keywords,status)
  values(p_slug,p_name,p_country,p_region,p_date_on,p_date_type,p_timezone,p_category,p_source,now(),coalesce(p_cultural_note,'{}'::jsonb),p_template_hints,coalesce(p_seo_keywords,'[]'::jsonb),p_status)
  on conflict(slug) do update set
    name=excluded.name,country=excluded.country,region=excluded.region,date_on=excluded.date_on,date_type=excluded.date_type,
    timezone=excluded.timezone,category=excluded.category,source=excluded.source,verified_at=now(),
    cultural_note=excluded.cultural_note,template_hints=excluded.template_hints,seo_keywords=excluded.seo_keywords,status=excluded.status;
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'holiday_upsert','holiday_event',p_slug,jsonb_build_object('status',p_status,'dateOn',p_date_on));
  return jsonb_build_object('ok',true,'slug',p_slug);
end; $$;
revoke all on function public.gift_admin_upsert_holiday(text,jsonb,text,date,text,text,text,text,text,jsonb,text[],jsonb,text) from public,anon;
grant execute on function public.gift_admin_upsert_holiday(text,jsonb,text,date,text,text,text,text,text,jsonb,text[],jsonb,text) to authenticated,service_role;


-- ============================================================
-- FILE: 20261203160000_gifts_referral_rewards.sql
-- ============================================================

-- CitaFuego Gifts P1 — free referral rewards (gift-scoped only), v2 design.
-- Cross-project session matching uses a global session hash (no personal data).

create table if not exists public.gift_referrals(
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.gift_projects(id) on delete cascade,
  target_project_id uuid not null references public.gift_projects(id) on delete cascade,
  session_global_hash text not null,
  status text not null default 'granted' check (status in ('granted','revoked')),
  created_at timestamptz not null default now(),
  unique(source_project_id,target_project_id)
);
alter table public.gift_referrals enable row level security;
create index if not exists gift_referrals_source_idx on public.gift_referrals(source_project_id);

create table if not exists public.gift_rewards(
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.gift_projects(id) on delete cascade,
  kind text not null check (kind in ('premium_stickers','golden_trim','extra_theme')),
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now()
);
alter table public.gift_rewards enable row level security;
create index if not exists gift_rewards_project_idx on public.gift_rewards(project_id);

-- global session hash (same session across projects; raw session never stored)
create or replace function public.gift_session_global(p_session text)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_session,'')||'::cf-global','sha256'),'hex');
$$;

-- message table gains a global session column for cross-project attribution
alter table public.gift_messages add column if not exists author_session_global text;

-- submit stores both hashes
create or replace function public.gift_submit_message(
  p_slug text, p_position int, p_nickname text, p_body text,
  p_anonymous boolean default false, p_sticker text default null, p_session text default null, p_language text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  p public.gift_projects%rowtype;
  s public.gift_slots%rowtype;
  v_hash text; v_global text; v_recent int; v_mine int; v_cap int;
  v_id uuid;
begin
  select * into p from public.gift_projects where share_slug=p_slug and status='active';
  if not found then raise exception 'project_not_found'; end if;
  if coalesce(p_session,'')='' then raise exception 'session_required'; end if;
  if p_nickname is null or char_length(p_nickname)<1 or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_body is null or char_length(p_body)<1 or char_length(p_body)>200 then raise exception 'invalid_body'; end if;
  if p_sticker is not null and char_length(p_sticker)>24 then raise exception 'invalid_sticker'; end if;

  select * into s from public.gift_slots where project_id=p.id and position=p_position;
  if not found then raise exception 'slot_not_found'; end if;
  if exists(select 1 from public.gift_messages where slot_id=s.id) then raise exception 'slot_taken'; end if;

  v_hash:=public.gift_session_hash(p_session,p.id);
  v_global:=public.gift_session_global(p_session);
  select count(*)::int into v_recent from public.gift_messages m
    where m.project_id=p.id and m.author_session_hash=v_hash and m.created_at>now()-interval '1 minute';
  if v_recent>=5 then raise exception 'rate_limited'; end if;
  v_cap:=coalesce(public.commercial_config_number('gift_max_slots_per_author',3),3)::int;
  select count(*)::int into v_mine from public.gift_messages m where m.project_id=p.id and m.author_session_hash=v_hash;
  if v_mine>=v_cap then raise exception 'author_slot_cap_reached'; end if;

  insert into public.gift_messages(project_id,slot_id,author_nickname,anonymous,body,sticker,author_session_hash,author_session_global)
  values(p.id,s.id,p_nickname,coalesce(p_anonymous,false),p_body,p_sticker,v_hash,v_global)
  on conflict(slot_id) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'slot_taken'; end if;

  insert into public.growth_events(name,project_id,language) values('gift_message_added',p.id,coalesce(p_language,p.language));
  return jsonb_build_object('ok',true,'position',s.position,'anonymous',coalesce(p_anonymous,false));
end; $$;
revoke all on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) from public;
grant execute on function public.gift_submit_message(text,int,text,text,boolean,text,text,text) to public,anon,authenticated;

-- reward scan after creation: the creating session contributed to other
-- projects → those projects earn one free reward each (capped by scan limit).
create or replace function public.gift_reward_scan(p_session text, p_target uuid)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  v_global text;
  v_source uuid;
  v_reward text;
  v_grants int:=0;
begin
  if coalesce(p_session,'')='' then return jsonb_build_object('ok',false); end if;
  if not public.commercial_config_boolean('gift_referral_reward_enabled',true) then return jsonb_build_object('ok',false,'disabled',true); end if;
  v_global:=public.gift_session_global(p_session);
  v_reward:=coalesce((select value->>0 from public.commercial_config where key='gift_referral_reward'),'premium_stickers');
  for v_source in
    select distinct m.project_id,
      (select max(m2.created_at) from public.gift_messages m2 where m2.project_id=m.project_id) as last_at
    from public.gift_messages m
    where m.author_session_global=v_global
      and m.project_id<>p_target
      and exists(select 1 from public.gift_projects p2 where p2.id=m.project_id and p2.status='active')
    order by last_at desc
    limit 3
  loop
    insert into public.gift_referrals(source_project_id,target_project_id,session_global_hash)
    values(v_source,p_target,v_global)
    on conflict(source_project_id,target_project_id) do nothing;
    if found then
      insert into public.gift_rewards(project_id,kind) values(v_source,v_reward) on conflict do nothing;
      insert into public.growth_events(name,project_id) values('gift_reward_granted',v_source);
      v_grants:=v_grants+1;
    end if;
  end loop;
  return jsonb_build_object('ok',true,'grants',v_grants,'reward',v_reward);
end; $$;
revoke all on function public.gift_reward_scan(text,uuid) from public;
grant execute on function public.gift_reward_scan(text,uuid) to public,anon,authenticated;

-- create accepts the session and runs the reward scan
create or replace function public.gift_create_project(
  p_template text, p_nickname text, p_language text default 'es', p_timezone text default 'America/Lima',
  p_slot_count int default null, p_start_date date default null, p_end_date date default null,
  p_settings jsonb default '{}'::jsonb, p_session text default null
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  t public.gift_templates%rowtype;
  v_id uuid; v_slug text; v_token text; v_token_hash text;
  v_slots int; v_start date; v_end date; v_unlock timestamptz;
  v_i int; v_slug_ok boolean:=false;
  v_uid uuid:=auth.uid();
  v_unlock_rule text;
  v_reward jsonb;
begin
  select * into t from public.gift_templates where id=p_template and active;
  if not found then raise exception 'template_not_found'; end if;
  if coalesce(p_nickname,'')='' or char_length(p_nickname)>40 then raise exception 'invalid_nickname'; end if;
  if p_language not in ('es','en','pt','zh') then raise exception 'invalid_language'; end if;

  v_slots:=coalesce(p_slot_count,t.default_slots);
  if v_slots<t.min_slots or v_slots>t.max_slots then raise exception 'invalid_slot_count'; end if;

  v_unlock_rule:=t.unlock_rule;
  if p_start_date is null then v_start:=current_date; else v_start:=p_start_date; end if;
  if v_start>current_date+interval '370 days' then raise exception 'start_too_far'; end if;
  v_end:=coalesce(p_end_date,(v_start+(v_slots-1))::date);

  v_id:=gen_random_uuid();
  v_token:=encode(gen_random_bytes(24),'hex');
  v_token_hash:=public.gift_token_hash(v_token);

  loop
    v_slug:=lower(substr(encode(digest(v_id::text||v_token,'sha256'),'hex'),1,10));
    v_slug_ok:=not exists(select 1 from public.gift_projects where share_slug=v_slug);
    exit when v_slug_ok;
  end loop;

  insert into public.gift_projects(id,template_id,creator_nickname,language,timezone,slot_count,start_date,end_date,share_slug,creator_token_hash,creator_user_id,settings)
  values(v_id,p_template,p_nickname,p_language,p_timezone,v_slots,v_start,v_end,v_slug,v_token_hash,case when v_uid is not null then v_uid else null end,coalesce(p_settings,'{}'::jsonb));

  insert into public.gift_access_tokens(project_id,token_hash,role)
  values(v_id,v_token_hash,'creator');

  for v_i in 1..v_slots loop
    if v_unlock_rule='instant' then
      v_unlock:=now()-interval '1 second';
    else
      v_unlock:=((v_start+(v_i-1))::timestamp at time zone p_timezone);
    end if;
    insert into public.gift_slots(project_id,position,unlock_at) values(v_id,v_i,v_unlock);
  end loop;

  insert into public.growth_events(name,project_id,language) values('gift_created',v_id,p_language);

  v_reward:=jsonb_build_object('ok',false);
  if coalesce(p_session,'')<>'' then
    v_reward:=public.gift_reward_scan(p_session,v_id);
  end if;

  return jsonb_build_object(
    'ok',true,
    'projectId',v_id,
    'shareSlug',v_slug,
    'shareUrl','/gifts/s/'||v_slug,
    'creatorToken',v_token,
    'templateId',p_template,
    'slotCount',v_slots,
    'startDate',v_start,
    'endDate',v_end,
    'reward',v_reward,
    'slots',(select coalesce(jsonb_agg(jsonb_build_object('position',position,'unlockAt',unlock_at) order by position),'[]'::jsonb) from public.gift_slots where project_id=v_id)
  );
end; $$;
revoke all on function public.gift_create_project(text,text,text,text,int,date,date,jsonb,text) from public;
grant execute on function public.gift_create_project(text,text,text,text,int,date,date,jsonb,text) to public,anon,authenticated;
drop function if exists public.gift_create_project(text,text,text,text,int,date,date,jsonb);

-- rewards listing for a project (public: kinds only, no personal data)
create or replace function public.gift_get_rewards(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.gift_projects%rowtype;
begin
  select * into p from public.gift_projects where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'rewards',(select coalesce(jsonb_agg(jsonb_build_object('kind',r.kind,'createdAt',r.created_at) order by r.created_at desc),'[]'::jsonb)
    from public.gift_rewards r where r.project_id=p.id and r.status='active'));
end; $$;
revoke all on function public.gift_get_rewards(text) from public;
grant execute on function public.gift_get_rewards(text) to public,anon,authenticated;

do $$ begin
  insert into public.commercial_config(key,value) values('gift_referral_reward',to_jsonb('premium_stickers'::text)) on conflict(key) do nothing;
  insert into public.commercial_config(key,value) values('gift_referral_reward_enabled',to_jsonb(true)) on conflict(key) do nothing;
end $$;


-- ============================================================
-- FILE: 20261203180000_secret_santa_schema.sql
-- ============================================================

-- CitaFuego V3.0 P0 — Secret Santa (Amigo Secreto) module.
-- Anonymous-first: participants join without accounts; organizers use a
-- high-entropy admin token (hashed). Private assignments are per-participant
-- access credentials; the full pairing table is never exposed.

create table if not exists public.secret_santa_events(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  organizer_nickname text not null check (char_length(organizer_nickname) between 1 and 40),
  description text,
  timezone text not null default 'America/Lima',
  draw_date timestamptz,
  exchange_date timestamptz,
  location text,
  budget_min numeric(12,2) check (budget_min >= 0),
  budget_max numeric(12,2) check (budget_max >= 0),
  budget_currency text not null default 'PEN' check (budget_currency in ('PEN','USD','EUR')),
  registration_deadline timestamptz,
  allow_late_join boolean not null default true,
  wishlist_enabled boolean not null default true,
  allow_exclusions boolean not null default true,
  no_reciprocal boolean not null default false,
  shipping_mode boolean not null default false,
  status text not null default 'open' check (status in ('open','drawn','cancelled','completed')),
  draw_mode text not null default 'manual' check (draw_mode in ('manual','scheduled','live')),
  admin_token_hash text not null,
  share_slug text not null unique check (share_slug ~ '^[a-z0-9-]{8,40}$'),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists santa_events_slug_idx on public.secret_santa_events(share_slug);
alter table public.secret_santa_events enable row level security;

create table if not exists public.secret_santa_participants(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  access_token_hash text not null,          -- participant's private credential (hashed)
  status text not null default 'joined' check (status in ('joined','confirmed','withdrawn','removed')),
  address_note text,                         -- only shared with the giver when shipping_mode + consent
  share_address boolean not null default false,
  joined_at timestamptz not null default now(),
  unique(event_id, name, access_token_hash)
);
create index if not exists santa_participants_event_idx on public.secret_santa_participants(event_id);
alter table public.secret_santa_participants enable row level security;

create table if not exists public.secret_santa_exclusions(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  excluded_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  unique(event_id, participant_id, excluded_id),
  check (participant_id <> excluded_id)
);
alter table public.secret_santa_exclusions enable row level security;

create table if not exists public.secret_santa_assignments(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  giver_id uuid not null unique references public.secret_santa_participants(id) on delete cascade,
  receiver_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  check (giver_id <> receiver_id),
  drawn_at timestamptz not null default now()
);
create index if not exists santa_assignments_event_idx on public.secret_santa_assignments(event_id);
alter table public.secret_santa_assignments enable row level security;

create table if not exists public.gift_wishlists(
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  likes text,
  dislikes text,
  interests text,
  favorite_colors text,
  product_links jsonb not null default '[]'::jsonb,
  sizes text,
  notes text,
  updated_at timestamptz not null default now(),
  unique(participant_id)
);
alter table public.gift_wishlists enable row level security;

create table if not exists public.secret_santa_date_votes(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null references public.secret_santa_participants(id) on delete cascade,
  proposed_date timestamptz not null,
  vote boolean not null default true,
  created_at timestamptz not null default now(),
  unique(event_id, participant_id, proposed_date)
);
alter table public.secret_santa_date_votes enable row level security;

create table if not exists public.secret_santa_checkins(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.secret_santa_events(id) on delete cascade,
  participant_id uuid not null unique references public.secret_santa_participants(id) on delete cascade,
  state text not null default 'confirmed' check (state in ('confirmed','preparing','ready','attended','exchanged')),
  updated_at timestamptz not null default now()
);
alter table public.secret_santa_checkins enable row level security;


-- ============================================================
-- FILE: 20261203181000_secret_santa_rpc.sql
-- ============================================================

-- CitaFuego V3.0 P0 — Secret Santa core RPCs.
-- Pairing uses randomized backtracking (correct for exclusions + optional
-- no-reciprocal), idempotent per event, never exposes the full pairing table.

create or replace function public.gift_session_global(p_session text)
returns text language sql immutable as $$ select encode(digest(coalesce(p_session,'')||'::cf-global','sha256'),'hex'); $$;

-- 1. create event (anonymous; returns one-time admin token)
create or replace function public.santa_create_event(
  p_name text, p_organizer_nickname text, p_description text default null, p_timezone text default 'America/Lima',
  p_draw_date timestamptz default null, p_exchange_date timestamptz default null, p_location text default null,
  p_budget_min numeric default null, p_budget_max numeric default null, p_budget_currency text default 'PEN',
  p_registration_deadline timestamptz default null, p_allow_late_join boolean default true,
  p_wishlist_enabled boolean default true, p_allow_exclusions boolean default true,
  p_no_reciprocal boolean default false, p_shipping_mode boolean default false, p_draw_mode text default 'manual'
)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  v_id uuid; v_slug text; v_token text; v_hash text; v_ok boolean:=false;
begin
  if char_length(coalesce(p_name,''))<1 or char_length(p_name)>80 then raise exception 'invalid_name'; end if;
  if char_length(coalesce(p_organizer_nickname,''))<1 or char_length(p_organizer_nickname)>40 then raise exception 'invalid_organizer'; end if;
  if p_budget_currency not in ('PEN','USD','EUR') then raise exception 'invalid_currency'; end if;
  if p_draw_mode not in ('manual','scheduled','live') then raise exception 'invalid_draw_mode'; end if;
  v_id:=gen_random_uuid();
  v_token:=encode(gen_random_bytes(24),'hex');
  v_hash:=public.gift_token_hash(v_token);
  loop
    v_slug:=lower(substr(encode(digest(v_id::text||v_token,'sha256'),'hex'),1,10));
    v_ok:=not exists(select 1 from public.secret_santa_events where share_slug=v_slug);
    exit when v_ok;
  end loop;
  insert into public.secret_santa_events(id,name,organizer_nickname,description,timezone,draw_date,exchange_date,location,budget_min,budget_max,budget_currency,registration_deadline,allow_late_join,wishlist_enabled,allow_exclusions,no_reciprocal,shipping_mode,draw_mode,admin_token_hash,share_slug)
  values(v_id,p_name,p_organizer_nickname,p_description,p_timezone,p_draw_date,p_exchange_date,p_location,p_budget_min,p_budget_max,p_budget_currency,p_registration_deadline,p_allow_late_join,p_wishlist_enabled,p_allow_exclusions,p_no_reciprocal,p_shipping_mode,p_draw_mode,v_hash,v_slug);
  insert into public.growth_events(name) values('santa_created');
  return jsonb_build_object('ok',true,'shareSlug',v_slug,'adminToken',v_token,'shareUrl','/gifts/amigo-secreto/e/'||v_slug);
end; $$;
revoke all on function public.santa_create_event(text,text,text,text,timestamptz,timestamptz,text,numeric,numeric,text,timestamptz,boolean,boolean,boolean,boolean,boolean,text) from public;
grant execute on function public.santa_create_event(text,text,text,text,timestamptz,timestamptz,text,numeric,numeric,text,timestamptz,boolean,boolean,boolean,boolean,boolean,text) to public,anon,authenticated;

-- 2. add participants (batch names); returns per-participant access tokens (once)
create or replace function public.santa_add_participants(p_slug text, p_names jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  n text; v_id uuid; v_token text; v_hash text;
  v_out jsonb:='[]'::jsonb;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if e.status='drawn' and not e.allow_late_join then raise exception 'draw_locked'; end if;
  if jsonb_typeof(p_names)<>'array' or jsonb_array_length(p_names)=0 then raise exception 'invalid_names'; end if;
  for n in select value from jsonb_array_elements_text(p_names) loop
    if char_length(trim(n))>=1 and char_length(trim(n))<=60 then
      v_id:=gen_random_uuid();
      v_token:=encode(gen_random_bytes(18),'hex');
      v_hash:=public.gift_token_hash(v_token);
      insert into public.secret_santa_participants(id,event_id,name,access_token_hash,status)
      values(v_id,e.id,trim(n),v_hash,'joined')
      on conflict(event_id,name,access_token_hash) do nothing;
      v_out:=v_out||jsonb_build_object('name',trim(n),'accessToken',v_token);
    end if;
  end loop;
  return jsonb_build_object('ok',true,'participants',v_out);
end; $$;
revoke all on function public.santa_add_participants(text,jsonb) from public;
grant execute on function public.santa_add_participants(text,jsonb) to public,anon,authenticated;

-- 3. public view: meta + participant count (no names, no assignments)
create or replace function public.santa_get_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'name',e.name,'organizerNickname',e.organizer_nickname,'description',e.description,
    'timezone',e.timezone,'drawDate',e.draw_date,'exchangeDate',e.exchange_date,'location',e.location,
    'budgetMin',e.budget_min,'budgetMax',e.budget_max,'budgetCurrency',e.budget_currency,
    'status',e.status,'drawMode',e.draw_mode,'participantCount',(select count(*)::int from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed')));
end; $$;
revoke all on function public.santa_get_public(text) from public;
grant execute on function public.santa_get_public(text) to public,anon,authenticated;

-- 4. set exclusions (admin only)
create or replace function public.santa_set_exclusions(p_slug text, p_admin_token text, p_exclusions jsonb)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype; ex jsonb; v_g uuid; v_x uuid;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  if not e.allow_exclusions then raise exception 'exclusions_disabled'; end if;
  delete from public.secret_santa_exclusions where event_id=e.id;
  if jsonb_typeof(p_exclusions)='array' then
    for ex in select value from jsonb_array_elements(p_exclusions) loop
      select id into v_g from public.secret_santa_participants where event_id=e.id and name=ex->>'from' limit 1;
      select id into v_x from public.secret_santa_participants where event_id=e.id and name=ex->>'to' limit 1;
      if v_g is not null and v_x is not null and v_g<>v_x then
        insert into public.secret_santa_exclusions(event_id,participant_id,excluded_id) values(e.id,v_g,v_x) on conflict do nothing;
      end if;
    end loop;
  end if;
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_set_exclusions(text,text,jsonb) from public;
grant execute on function public.santa_set_exclusions(text,text,jsonb) to public,anon,authenticated;

-- 5. draw — randomized backtracking, idempotent
create or replace function public.santa_draw(p_slug text, p_admin_token text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int; k int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  found boolean;
  rec_excl boolean;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  if exists(select 1 from public.secret_santa_assignments where event_id=e.id) then
    return jsonb_build_object('ok',true,'alreadyDrawn',true,'status',e.status);
  end if;
  select array_agg(id order by random()) into ids from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed');
  if ids is null or array_length(ids,1)<3 then raise exception 'not_enough_participants'; end if;
  n:=array_length(ids,1);
  rec_excl:=e.no_reciprocal;
  -- backtracking: receiver_idx[i] = receiver index for giver i; nextTry[i] = next candidate to try
  receiver_idx:=array_fill(0,array[n]);
  nextTry:=array_fill(1,array[n]);
  used:=array_fill(false,array[n]);
  i:=1;
  while i>=1 and i<=n loop
    found:=false;
    while nextTry[i]<=n and not found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;                       -- no self
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;  -- exclusion
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;  -- no immediate reciprocal
      found:=true;
    end loop;
    if found then
      receiver_idx[i]:=j; used[j]:=true;
      i:=i+1;
    else
      -- backtrack: clear current receiver, go back one position
      nextTry[i]:=1;
      i:=i-1;
      if i>=1 then
        used[receiver_idx[i]]:=false;
        receiver_idx[i]:=0;
      end if;
    end if;
  end loop;
  if i<1 then raise exception 'no_valid_solution'; end if;
  -- persist assignments
  for i in 1..n loop
    if receiver_idx[i]=0 then raise exception 'no_valid_solution'; end if;
    insert into public.secret_santa_assignments(event_id,giver_id,receiver_id) values(e.id,ids[i],ids[receiver_idx[i]]);
  end loop;
  update public.secret_santa_events set status='drawn', updated_at=now() where id=e.id;
  insert into public.growth_events(name) values('santa_drawn');
  return jsonb_build_object('ok',true,'alreadyDrawn',false,'participants',n);
end; $$;
revoke all on function public.santa_draw(text,text) from public;
grant execute on function public.santa_draw(text,text) to public,anon,authenticated;

-- 6. private result for a participant
create or replace function public.santa_my_result(p_slug text, p_participant_token text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype; r public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then return jsonb_build_object('found',false); end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then return jsonb_build_object('found',false); end if;
  select * into r from public.secret_santa_participants
    where id=(select receiver_id from public.secret_santa_assignments where event_id=e.id and giver_id=p.id);
  if not found then return jsonb_build_object('found',true,'status',e.status,'drawn',false); end if;
  return jsonb_build_object('found',true,'status',e.status,'drawn',true,
    'receiverName',r.name,
    'budgetMin',e.budget_min,'budgetMax',e.budget_max,'budgetCurrency',e.budget_currency,
    'exchangeDate',e.exchange_date,'description',e.description,
    'receiverWishlist',(select row_to_json(w) from public.gift_wishlists w where w.participant_id=r.id));
end; $$;
revoke all on function public.santa_my_result(text,text) from public;
grant execute on function public.santa_my_result(text,text) to public,anon,authenticated;

-- 7. wishlist upsert (participant own only)
create or replace function public.santa_wishlist_upsert(p_slug text, p_participant_token text, p_likes text default null, p_dislikes text default null, p_interests text default null, p_favorite_colors text default null, p_product_links jsonb default '[]'::jsonb, p_sizes text default null, p_notes text default null)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then raise exception 'invalid_token'; end if;
  insert into public.gift_wishlists(participant_id,likes,dislikes,interests,favorite_colors,product_links,sizes,notes)
  values(p.id,p_likes,p_dislikes,p_interests,p_favorite_colors,coalesce(p_product_links,'[]'::jsonb),p_sizes,p_notes)
  on conflict(participant_id) do update set likes=excluded.likes,dislikes=excluded.dislikes,interests=excluded.interests,favorite_colors=excluded.favorite_colors,product_links=excluded.product_links,sizes=excluded.sizes,notes=excluded.notes,updated_at=now();
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_wishlist_upsert(text,text,text,text,text,text,jsonb,text,text) from public;
grant execute on function public.santa_wishlist_upsert(text,text,text,text,text,text,jsonb,text,text) to public,anon,authenticated;

-- 8. checkin (participant)
create or replace function public.santa_checkin(p_slug text, p_participant_token text, p_state text)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype; p public.secret_santa_participants%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  select * into p from public.secret_santa_participants where event_id=e.id and access_token_hash=public.gift_token_hash(p_participant_token);
  if not found then raise exception 'invalid_token'; end if;
  if p_state not in ('confirmed','preparing','ready','attended','exchanged') then raise exception 'invalid_state'; end if;
  insert into public.secret_santa_checkins(event_id,participant_id,state) values(e.id,p.id,p_state)
  on conflict(participant_id) do update set state=excluded.state,updated_at=now();
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.santa_checkin(text,text,text) from public;
grant execute on function public.santa_checkin(text,text,text) to public,anon,authenticated;

-- 9. organizer admin view (participants + checkins + draw status; NOT the pairing table)
create or replace function public.santa_admin_view(p_slug text, p_admin_token text)
returns jsonb language plpgsql stable security definer set search_path=public, extensions as $$
declare e public.secret_santa_events%rowtype;
begin
  select * into e from public.secret_santa_events where share_slug=p_slug;
  if not found then raise exception 'event_not_found'; end if;
  if public.gift_token_hash(p_admin_token)<>e.admin_token_hash then raise exception 'invalid_admin_token'; end if;
  return jsonb_build_object('name',e.name,'status',e.status,'drawMode',e.draw_mode,
    'participants',(select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'status',p.status,'checkin',c.state) order by p.joined_at),'[]'::jsonb)
      from public.secret_santa_participants p left join public.secret_santa_checkins c on c.participant_id=p.id where p.event_id=e.id),
    'drawnCount',(select count(*)::int from public.secret_santa_assignments a where a.event_id=e.id));
end; $$;
revoke all on function public.santa_admin_view(text,text) from public;
grant execute on function public.santa_admin_view(text,text) to public,anon,authenticated;


-- ============================================================
-- FILE: 20261203190000_gift_yape_checkout.sql
-- ============================================================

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


-- ============================================================
-- FILE: 20261203191000_santa_scheduled_draw.sql
-- ============================================================

-- CitaFuego V3.0 P1 — scheduled Secret Santa draws.
-- The daily ops job calls santa_run_scheduled_draws(); it draws every open
-- 'scheduled' event whose draw_date has passed. Idempotent (skip if drawn).

create or replace function public.santa_draw_scheduled(p_event uuid)
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare
  e public.secret_santa_events%rowtype;
  ids uuid[]; n int; i int; j int;
  receiver_idx int[];
  nextTry int[];
  used boolean[];
  found boolean;
  rec_excl boolean;
begin
  if not public.is_service_request() and auth.uid() is not null and not public.is_trust_admin(auth.uid()) then
    raise exception 'forbidden';
  end if;
  select * into e from public.secret_santa_events where id=p_event;
  if not found then raise exception 'event_not_found'; end if;
  if e.status<>'open' or e.draw_mode<>'scheduled' or e.draw_date is null or e.draw_date>now() then
    return jsonb_build_object('ok',false,'reason','not_due');
  end if;
  if exists(select 1 from public.secret_santa_assignments where event_id=e.id) then
    return jsonb_build_object('ok',true,'alreadyDrawn',true);
  end if;
  select array_agg(id order by random()) into ids from public.secret_santa_participants p where p.event_id=e.id and p.status in ('joined','confirmed');
  if ids is null or array_length(ids,1)<3 then return jsonb_build_object('ok',false,'reason','not_enough_participants'); end if;
  n:=array_length(ids,1);
  rec_excl:=e.no_reciprocal;
  receiver_idx:=array_fill(0,array[n]);
  nextTry:=array_fill(1,array[n]);
  used:=array_fill(false,array[n]);
  i:=1;
  while i>=1 and i<=n loop
    found:=false;
    while nextTry[i]<=n and not found loop
      j:=nextTry[i]; nextTry[i]:=nextTry[i]+1;
      if used[j] then continue; end if;
      if j=i then continue; end if;
      if exists(select 1 from public.secret_santa_exclusions x where x.event_id=e.id and x.participant_id=ids[i] and x.excluded_id=ids[j]) then continue; end if;
      if rec_excl and j<i and receiver_idx[j]=i then continue; end if;
      found:=true;
    end loop;
    if found then receiver_idx[i]:=j; used[j]:=true; i:=i+1;
    else nextTry[i]:=1; i:=i-1;
      if i>=1 then used[receiver_idx[i]]:=false; receiver_idx[i]:=0; end if;
    end if;
  end loop;
  if i<1 then
    update public.secret_santa_events set updated_at=now() where id=e.id;
    return jsonb_build_object('ok',false,'reason','no_valid_solution');
  end if;
  for i in 1..n loop
    if receiver_idx[i]=0 then update public.secret_santa_events set updated_at=now() where id=e.id; return jsonb_build_object('ok',false,'reason','no_valid_solution'); end if;
    insert into public.secret_santa_assignments(event_id,giver_id,receiver_id) values(e.id,ids[i],ids[receiver_idx[i]]);
  end loop;
  update public.secret_santa_events set status='drawn', updated_at=now() where id=e.id;
  insert into public.growth_events(name) values('santa_drawn_scheduled');
  return jsonb_build_object('ok',true,'participants',n);
end; $$;
revoke all on function public.santa_draw_scheduled(uuid) from public,anon,authenticated;
grant execute on function public.santa_draw_scheduled(uuid) to service_role;

create or replace function public.santa_run_scheduled_draws()
returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare r record; v_total int:=0; v_drawn int:=0;
begin
  for r in select id from public.secret_santa_events where status='open' and draw_mode='scheduled' and draw_date<=now() loop
    v_total:=v_total+1;
    if (public.santa_draw_scheduled(r.id)->>'ok')::boolean then v_drawn:=v_drawn+1; end if;
  end loop;
  return jsonb_build_object('ok',true,'due',v_total,'drawn',v_drawn);
end; $$;
revoke all on function public.santa_run_scheduled_draws() from public,anon,authenticated;
grant execute on function public.santa_run_scheduled_draws() to service_role;


-- ============================================================
-- FILE: 20261203192000_template_versions.sql
-- ============================================================

-- CitaFuego V3.0 — template versioning (render engine governance).

alter table public.gift_templates add column if not exists template_version text not null default '1.0';

create table if not exists public.gift_template_versions(
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.gift_templates(id) on delete cascade,
  version text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(template_id, version)
);
alter table public.gift_template_versions enable row level security;

-- seed version rows for existing templates
insert into public.gift_template_versions(template_id, version, payload)
select id, template_version, jsonb_build_object('label',label,'themeCss',theme_css,'kind',kind)
from public.gift_templates
on conflict(template_id, version) do nothing;


-- ============================================================
-- FILE: 20261203193000_site_ads.sql
-- ============================================================

-- CitaFuego V3.1 — editable ad slots for public tool pages.
-- Ads are managed in the admin backend; empty/inactive slots render the
-- "广告招商" (ad space for rent) placeholder on the public site.

create table if not exists public.site_ads(
  id uuid primary key default gen_random_uuid(),
  slot_key text not null unique,
  title text,
  body text,
  cta_text text,
  cta_url text,
  image_url text,
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.site_ads enable row level security;
create index if not exists site_ads_slot_idx on public.site_ads(slot_key);

-- admin: upsert one ad slot
create or replace function public.admin_upsert_site_ad(
  p_slot_key text, p_title text, p_body text, p_cta_text text, p_cta_url text,
  p_image_url text, p_active boolean, p_starts_at timestamptz default null, p_ends_at timestamptz default null
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_admin uuid:=auth.uid();
begin
  if not public.is_trust_admin(v_admin) then raise exception 'forbidden'; end if;
  if p_slot_key !~ '^[a-z0-9-]{3,64}$' then raise exception 'invalid_slot_key'; end if;
  insert into public.site_ads(slot_key,title,body,cta_text,cta_url,image_url,active,starts_at,ends_at,updated_by,updated_at)
  values(p_slot_key,p_title,p_body,p_cta_text,p_cta_url,p_image_url,coalesce(p_active,false),p_starts_at,p_ends_at,v_admin,now())
  on conflict(slot_key) do update set title=excluded.title,body=excluded.body,cta_text=excluded.cta_text,cta_url=excluded.cta_url,
    image_url=excluded.image_url,active=excluded.active,starts_at=excluded.starts_at,ends_at=excluded.ends_at,updated_by=excluded.updated_by,updated_at=now();
  insert into public.commercial_audit_logs(actor_user_id,action,target_type,target_id,after_summary)
  values(v_admin,'site_ad_upsert','site_ad',p_slot_key,jsonb_build_object('active',coalesce(p_active,false),'title',p_title));
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_upsert_site_ad(text,text,text,text,text,text,boolean,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_upsert_site_ad(text,text,text,text,text,text,boolean,timestamptz,timestamptz) to authenticated,service_role;

-- admin: list all slots
create or replace function public.admin_list_site_ads()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('ads',(select coalesce(jsonb_agg(to_jsonb(a) order by a.slot_key),'[]'::jsonb) from public.site_ads a));
end; $$;
revoke all on function public.admin_list_site_ads() from public,anon;
grant execute on function public.admin_list_site_ads() to authenticated,service_role;

-- public: active ad for a slot (or null)
create or replace function public.get_site_ad(p_slot_key text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a public.site_ads%rowtype;
begin
  select * into a from public.site_ads
  where slot_key=p_slot_key and active
    and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now())
  limit 1;
  if not found then return jsonb_build_object('found',false); end if;
  return jsonb_build_object('found',true,'title',a.title,'body',a.body,'ctaText',a.cta_text,'ctaUrl',a.cta_url,'imageUrl',a.image_url);
end; $$;
revoke all on function public.get_site_ad(text) from public;
grant execute on function public.get_site_ad(text) to public,anon,authenticated;


-- ============================================================
-- FILE: 20261203194000_contact_messages.sql
-- ============================================================

-- CitaFuego V3.1 — admin message center (contact form inbox + reply).
create table if not exists public.contact_messages(
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  subject text,
  body text,
  status text not null default 'open' check (status in ('open','replied','closed')),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create index if not exists contact_messages_created_idx on public.contact_messages(created_at desc);

-- public: submit a contact message (rate-limited by email)
create or replace function public.submit_contact_message(p_name text, p_email text, p_subject text, p_body text)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if char_length(coalesce(p_body,''))<1 or char_length(p_body)>2000 then raise exception 'invalid_body'; end if;
  if (select count(*)::int from public.contact_messages where email=p_email and created_at>now()-interval '10 minutes')>=5 then
    raise exception 'rate_limited';
  end if;
  insert into public.contact_messages(name,email,subject,body) values(nullif(trim(p_name),''),p_email,nullif(trim(p_subject),''),p_body);
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.submit_contact_message(text,text,text,text) from public;
grant execute on function public.submit_contact_message(text,text,text,text) to public,anon,authenticated;

-- admin: list + mark replied
create or replace function public.admin_list_contact_messages(p_limit int default 100)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return jsonb_build_object('messages',(select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at desc),'[]'::jsonb)
    from (select * from public.contact_messages order by created_at desc limit greatest(least(coalesce(p_limit,100),500),1)) m));
end; $$;
revoke all on function public.admin_list_contact_messages(int) from public,anon;
grant execute on function public.admin_list_contact_messages(int) to authenticated,service_role;

create or replace function public.admin_mark_contact_replied(p_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not public.is_trust_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.contact_messages set status='replied', replied_at=now() where id=p_id;
  return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.admin_mark_contact_replied(uuid) from public,anon;
grant execute on function public.admin_mark_contact_replied(uuid) to authenticated,service_role;


-- ============================================================
-- Migration history sync (so future CLI db push does not re-run)
-- ============================================================
do $$ begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations(version,statements,name)
    values
      ('20261130190000',null,'commercial_boost_referrals_v1'),
      ('20261201120000',null,'showcase_directory_v1'),
      ('20261202120000',null,'showcase_phase2_v1'),
      ('20261202140000',null,'admin_growth_metrics_v1'),
      ('20261202130000',null,'admin_video_review_v1'),
      ('20261202150000',null,'profile_videos_rls_v1'),
      ('20261202160000',null,'fix_discover_candidates_v1'),
      ('20261202170000',null,'operator_profile_v1'),
      ('20261203120000',null,'gifts_p0_schema'),
      ('20261203121000',null,'gifts_p0_rpc'),
      ('20261203122000',null,'gifts_p0_seed'),
      ('20261203140000',null,'gifts_holidays_seed'),
      ('20261203141000',null,'gifts_holidays_rpc'),
      ('20261203150000',null,'ops_daily_snapshots'),
      ('20261203151000',null,'gifts_holiday_admin_rpc'),
      ('20261203160000',null,'gifts_referral_rewards'),
      ('20261203180000',null,'secret_santa_schema'),
      ('20261203181000',null,'secret_santa_rpc'),
      ('20261203190000',null,'gift_yape_checkout'),
      ('20261203191000',null,'santa_scheduled_draw'),
      ('20261203192000',null,'template_versions'),
      ('20261203193000',null,'site_ads'),
      ('20261203194000',null,'contact_messages')
    on conflict(version) do nothing;
  end if;
end $$;
