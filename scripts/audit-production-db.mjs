#!/usr/bin/env node
/**
 * Read-only production database audit.
 *
 * The script only emits aggregate counts and schema metadata. It must never be
 * extended to dump emails, phone numbers, dates of birth, message bodies,
 * payment credentials or precise locations into workflow logs.
 */
const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
if (!token || !projectRef) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF');
  process.exit(1);
}

const endpoint = `https://api.supabase.com/v1/projects/${encodeURIComponent(projectRef)}/database/query`;

async function query(sql) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!response.ok) {
    throw new Error(`Management API ${response.status}: ${typeof body === 'string' ? body.slice(0, 400) : JSON.stringify(body).slice(0, 400)}`);
  }
  return body;
}

async function safeQuery(label, sql) {
  try {
    const rows = await query(sql);
    console.log(`\n### ${label}`);
    console.log(JSON.stringify(rows, null, 2));
    return { ok: true, rows };
  } catch (error) {
    console.log(`\n### ${label} ERROR`);
    console.log(error instanceof Error ? error.message : String(error));
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

const tables = [
  'profiles', 'user_private', 'profile_photos', 'dating_preferences', 'interactions',
  'matches', 'messages', 'catalog_products', 'catalog_prices', 'purchases',
  'entitlement_ledger', 'boost_activations', 'referral_codes', 'referral_attributions',
  'user_notifications', 'feature_flags', 'commercialization_providers',
  'products', 'payment_orders', 'payment_transactions', 'webhook_events',
  'boost_entitlements', 'referrals', 'referral_rewards', 'profile_impressions',
  'profile_visits', 'commercial_config', 'schema_migrations',
];

console.log(`CitaFuego production read-only audit for project ${projectRef}`);
console.log(`timestamp=${new Date().toISOString()}`);

await safeQuery('database version', 'select current_database() as database, current_setting(\'server_version\') as server_version, now() as now_utc');

await safeQuery('applied migrations (managed table if present)', `
  select version, name
  from supabase_migrations.schema_migrations
  order by version desc
  limit 12
`);

await safeQuery('relevant public tables', `
  select table_name
  from information_schema.tables
  where table_schema='public'
    and table_name = any(${JSON.stringify(tables)}::text[])
  order by table_name
`);

await safeQuery('core aggregate counts', `
  select
    (select count(*) from auth.users) as auth_users,
    (select count(*) from public.profiles) as profiles,
    (select count(*) from public.profile_photos) as profile_photos,
    (select count(*) from public.profile_photos where status='approved') as approved_photos,
    (select count(*) from public.interactions) as interactions,
    (select count(*) from public.matches where status='active') as active_matches,
    (select count(*) from public.messages where status='sent') as sent_messages,
    (select count(*) from public.boost_activations) as boost_activations,
    (select count(*) from public.referral_codes) as referral_codes,
    (select count(*) from public.referral_attributions) as referral_attributions,
    (select count(*) from public.purchases) as purchases
`);

await safeQuery('profile status distribution', `
  select status::text as status, count(*)::int as total
  from public.profiles
  group by status
  order by total desc
`);

await safeQuery('recent activity windows', `
  select
    (select count(*) from public.profiles where last_active_at > now() - interval '7 days') as active_7d,
    (select count(*) from public.profiles where created_at > now() - interval '7 days') as new_7d,
    (select count(*) from public.profiles where status='active' and last_active_at > now() - interval '7 days') as active_profiles_7d,
    (select count(*) from public.profiles where status='active' and profile_completion >= 80) as profiles_80_active,
    (select count(*) from public.profiles p where p.status='active' and exists (select 1 from public.profile_photos ph where ph.user_id=p.id and ph.status='approved')) as active_with_approved_photo
`);

await safeQuery('catalog', `
  select id, kind, name, tier, active, entitlements
  from public.catalog_products
  order by id
`);

await safeQuery('catalog prices for Peru', `
  select product_id, currency, amount_minor, billing_period, cohort, active, valid_from, valid_to
  from public.catalog_prices
  where country_code='PE'
  order by product_id, valid_from desc
`);

await safeQuery('purchase status distribution', `
  select provider, status, count(*)::int as total, coalesce(sum(amount_minor),0)::bigint as amount_minor
  from public.purchases
  group by provider, status
  order by provider, status
`);

await safeQuery('boost activation sources', `
  select source, count(*)::int as total, min(started_at) as first_started, max(ends_at) as last_end
  from public.boost_activations
  group by source
  order by total desc
`);

await safeQuery('feature flags relevant to commerce', `
  select key, enabled, updated_at
  from public.feature_flags
  where key in (
    'PAYMENTS_ENABLED','PAID_BOOST_ENABLED','COMMERCIALIZATION_ENABLED',
    'MEMBERSHIP_ENABLED','CREATOR_PROGRAM_ENABLED'
  )
  order by key
`);

await safeQuery('provider configuration summary', `
  select provider_slug, provider_kind, status, secret_env_refs, account_reference, updated_at
  from public.commercialization_providers
  order by provider_slug
`);

await safeQuery('referral table columns', `
  select table_name, column_name, data_type
  from information_schema.columns
  where table_schema='public'
    and table_name in ('referral_codes','referral_attributions')
  order by table_name, ordinal_position
`);

await safeQuery('boost table columns', `
  select table_name, column_name, data_type
  from information_schema.columns
  where table_schema='public'
    and table_name in ('boost_activations','entitlement_ledger')
  order by table_name, ordinal_position
`);

await safeQuery('notification and admin audit surface', `
  select
    (select count(*) from public.user_notifications) as notifications,
    (select count(*) from public.user_notifications where read_at is null) as unread_notifications,
    (select count(*) from public.admin_audit_log) as admin_audit_rows,
    (select count(*) from public.admin_user_roles) as admin_role_rows
`);

console.log('\nAUDIT_DONE');
