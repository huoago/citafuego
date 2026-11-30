#!/usr/bin/env node
/**
 * Manually applies the additive commercial migration through the Supabase
 * Management API. This script is intentionally fail-closed:
 *   - requires SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF;
 *   - requires APPLY_COMMERCIAL_MIGRATION=APPLY;
 *   - refuses to run if the target tables already exist;
 *   - prints status and checksum, never credentials or user data.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';

const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
const confirmation = process.env.APPLY_COMMERCIAL_MIGRATION?.trim();
const migrationFile = 'supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql';
const version = '20261130190000_commercial_boost_referrals_v1';

if (confirmation !== 'APPLY') {
  console.error('Refusing to apply: set APPLY_COMMERCIAL_MIGRATION=APPLY.');
  process.exit(1);
}
if (!token || !projectRef) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF.');
  process.exit(1);
}
if (!fs.existsSync(migrationFile)) {
  console.error(`Missing migration file: ${migrationFile}`);
  process.exit(1);
}

const sql = fs.readFileSync(migrationFile, 'utf8');
const checksum = `sha256-${crypto.createHash('sha256').update(sql).digest('hex')}`;
const endpoint = `https://api.supabase.com/v1/projects/${encodeURIComponent(projectRef)}/database/query`;

async function query(text) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: text }),
  });
  const raw = await response.text();
  let body;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    body = raw;
  }
  if (!response.ok) throw new Error(`Management API ${response.status}: ${typeof body === 'string' ? body.slice(0, 500) : JSON.stringify(body).slice(0, 500)}`);
  return body;
}

const existing = await query(`
  select
    to_regclass('public.boost_entitlements') as entitlements,
    to_regclass('public.payment_orders') as orders,
    to_regclass('public.commercial_migration_ledger') as ledger
`);
const row = Array.isArray(existing) ? existing[0] : null;
if (row?.entitlements || row?.orders) {
  console.log('Commercial tables already exist. Migration is a no-op.');
  console.log(`checksum=${checksum}`);
  process.exit(0);
}

console.log(`Applying ${version}`);
console.log(`checksum=${checksum}`);
await query(sql);

const verify = await query(`
  select
    (select count(*) from public.products where id in ('BOOST_7D','REFERRAL_BOOST_3D')) as products,
    (select count(*) from public.commercial_config) as config_rows,
    (select to_regprocedure('public.get_my_boost_dashboard()')) as dashboard_rpc,
    (select to_regprocedure('public.get_discover_page_v3(integer,integer)')) as discover_rpc
`);
console.log('verification', JSON.stringify(verify));
const verified = Array.isArray(verify) ? verify[0] : null;
if (Number(verified?.products) !== 2) throw new Error('Product verification failed');

await query(`
  insert into public.commercial_migration_ledger(version,checksum,applied_by)
  values ('${version.replaceAll("'", "''")}','${checksum.replaceAll("'", "''")}','ci-manual')
  on conflict(version) do update set checksum=excluded.checksum,applied_at=now();
`);
console.log('MIGRATION_APPLIED');
