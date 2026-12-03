import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');
const migrationPath = 'supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql';

test('commercial migration fixes the product price and durations and never auto-renews', () => {
  const sql = read(migrationPath);
  assert.match(sql, /\('BOOST_7D','BOOST_7D','Impulso de perfil – 7 días'/);
  assert.match(sql, /'profile_boost',199,'USD',168,true/);
  assert.match(sql, /'REFERRAL_BOOST_3D'.*'referral_reward',0,'USD',72,true/);
  assert.match(sql, /referral_monthly_cap','5'/);
  assert.match(sql, /referral_hold_hours','24'/);
  assert.match(sql, /referral_activation_window_days','30'/);
  assert.match(sql, /min_active_candidates','30'/);
  assert.match(sql, /boosted_page_ratio','0\.40'/);
  assert.match(sql, /paid_priority_weight','2\.5'/);
  assert.match(sql, /referral_priority_weight','1\.5'/);
  assert.match(sql, /normal_priority_weight','1\.0'/);
  assert.match(sql, /paypal_sandbox_only','true'/);
  assert.match(sql, /update public\.catalog_products set active=false where id='boost_30m'/);
});

test('entitlements preserve paid priority and free remaining time in one queue', () => {
  const sql = read(migrationPath);
  assert.match(sql, /status text not null default 'queued'.*'pending','queued','active','paused','expired','revoked'/s);
  assert.match(sql, /v_active\.boost_type='referral_3d'/);
  assert.match(sql, /status='paused'/);
  assert.match(sql, /remaining_seconds=greatest\(0,floor\(extract\(epoch from \(expires_at-now\(\)\)\)\)::int\)/);
  assert.match(sql, /status='active',\s*start_at=now\(\),\s*expires_at=now\(\)\+make_interval\(secs=>greatest\(1,v_next\.remaining_seconds\)\)/);
  assert.match(sql, /unique\(user_id,source_type,source_id\)/);
  assert.match(sql, /if p_amount_minor<>199 or upper\(coalesce\(p_currency,''\)\)<>'USD'/);
  assert.match(sql, /service_privilege_required/);
});

test('verified impressions require visible ratio, duration, session dedupe and safety checks', () => {
  const sql = read(migrationPath);
  assert.match(sql, /visible_ratio numeric\(5,4\) not null check \(visible_ratio between 0\.5 and 1\)/);
  assert.match(sql, /duration_ms integer not null check \(duration_ms between 1000 and 300000\)/);
  assert.match(sql, /unique\(viewer_user_id,profile_user_id,session_id\)/);
  assert.match(sql, /p_visible_ratio<0\.5/);
  assert.match(sql, /p_duration_ms<1000/);
  assert.match(sql, /staff_not_counted/);
  assert.match(sql, /test_account/);
  assert.match(sql, /can_view_social_profile/);
  assert.match(sql, /profile_impressions/);
  assert.match(sql, /profile_visits/);
});

test('recommendation query uses live weights, fairness and a 40 percent boosted cap', () => {
  const sql = read(migrationPath);
  assert.match(sql, /public\.boost_weight_for_user\(d\.profile_id\)/);
  assert.match(sql, /case when not exists\(select 1 from public\.profile_impressions/);
  assert.match(sql, /base\.created_at>now\(\)-interval '7 days'/);
  assert.match(sql, /v_quota:=greatest\(0,floor\(v_limit\*v_ratio\)::int\)/);
  assert.match(sql, /row_number\(\) over\(partition by scored\.boosted/);
  assert.match(sql, /where \(not r\.boosted\) or r\.boost_rank<=v_quota/);
  assert.match(sql, /where \(not v_has_plus or/);
});

test('PayPal integration uses Orders v2, verifies capture and merchant and validates webhooks', () => {
  const client = read('src/lib/paypal/client.ts');
  const config = read('src/lib/paypal/config.ts');
  const create = read('src/app/api/payments/paypal/create-order/route.ts');
  const capture = read('src/app/api/payments/paypal/capture-order/route.ts');
  const webhook = read('src/app/api/payments/paypal/webhook/route.ts');
  assert.match(client, /\/v2\/checkout\/orders/);
  assert.match(client, /\/v2\/checkout\/orders\/\$\{encodeURIComponent\(paypalOrderId\)\}\/capture/);
  assert.match(client, /verify-webhook-signature/);
  assert.match(client, /PayPal-Request-Id/);
  assert.match(config, /PAYPAL_ENV/);
  assert.match(config, /PAYPAL_LIVE_APPROVED/);
  assert.match(config, /api-m\.sandbox\.paypal\.com/);
  assert.match(create, /amountMinor: 199/);
  assert.match(create, /currency: 'USD'/);
  assert.match(capture, /captureInternalOrder/);
  assert.match(read('src/lib/commercial/payments.ts'), /capture\.payeeMerchantId !== config\.merchantId/);
  assert.match(webhook, /signature_verified/);
  assert.match(webhook, /finalizePaypalCapture/);
  assert.match(read('src/lib/commercial/payments.ts'), /finalize_boost_order/);
  assert.match(webhook, /refund_boost_order/);
  assert.match(webhook, /webhook_events/);
});

test('commercial routes and user surfaces exist without fake checkout state', () => {
  for (const route of [
    'src/app/api/payments/paypal/create-order/route.ts',
    'src/app/api/payments/paypal/capture-order/route.ts',
    'src/app/api/payments/paypal/webhook/route.ts',
    'src/app/api/payments/paypal/return/route.ts',
    'src/app/api/payments/paypal/readiness/route.ts',
    'src/app/api/payments/orders/[id]/route.ts',
    'src/app/api/boost/status/route.ts',
    'src/app/api/impressions/route.ts',
    'src/app/api/profile/visit/route.ts',
    'src/app/api/admin/boost-config/route.ts',
    'src/app/api/cron/commercial-boost/route.ts',
    'src/app/boost/page.tsx',
    'src/app/(app)/me/boost/page.tsx',
    'src/app/(app)/invitar/page.tsx',
    'src/app/invite/page.tsx',
    'src/app/admin/revenue/page.tsx',
  ]) assert.equal(existsSync(route), true, route);

  const boost = read('src/app/boost/page.tsx');
  assert.match(boost, /7 días de mayor visibilidad/);
  assert.match(boost, /Prioridad en recomendaciones compatibles/);
  assert.match(boost, /Estadísticas reales de exposición/);
  assert.match(boost, /Pago único/);
  assert.match(boost, /Sin renovación automática/);
  assert.match(boost, /No garantiza likes ni matches/);
  assert.match(boost, /Impulso de perfil – 7 días/);
  assert.doesNotMatch(boost, /\bcountdown\b|contador|personas comprando|descuento/i);

  const button = read('src/components/commercial/boost-purchase-button.tsx');
  assert.match(button, /Activar impulso por US\$1\.99/);
  assert.doesNotMatch(button, /setTimeout|countdown|personas comprando/i);
});

test('referral anti-abuse is server-side and capped per Lima month', () => {
  const sql = read(migrationPath);
  assert.match(sql, /current_lima_month_key/);
  assert.match(sql, /shared_device/);
  assert.match(sql, /self_referral_not_allowed/);
  assert.match(sql, /monthly_cap_reached/);
  assert.match(sql, /status='rejected'/);
  assert.match(sql, /status='fraud'/);
  assert.match(sql, /v_completion>=80/);
  assert.match(sql, /v_verified/);
  assert.match(sql, /v_used_platform/);
  assert.match(sql, /inviter_user_id=auth\.uid\(\)/);
});

test('commercial secrets are documented but never public', () => {
  const env = read('.env.example');
  for (const key of ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_WEBHOOK_ID', 'PAYPAL_MERCHANT_ID', 'PAYPAL_LIVE_APPROVED', 'BOOST_CRON_SECRET']) {
    assert.match(env, new RegExp(`^${key}=`, 'm'));
    assert.doesNotMatch(env, new RegExp(`NEXT_PUBLIC_${key}`));
  }
});
