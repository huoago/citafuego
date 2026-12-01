# Database Migration

**File:** `supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql`
**SHA-256:** `sha256-3fddbbb81474a2bbbb0a085d412bf6090a0a7ec9ebe99d3a2b9e9cae6c18fad4`
**Status:** validated in PGlite/PostgreSQL 17 WASM; **not applied to production**.

## 1. What it adds

Additive tables:

- `products` — BOOST_7D and REFERRAL_BOOST_3D.
- `commercial_config` — weights, durations, referral limits, density threshold, 40% ratio, feature switches.
- `commercial_test_accounts` — isolates QA accounts from real recommendation pools.
- `payment_orders`, `payment_transactions`, `webhook_events`.
- `boost_entitlements` — single queue for paid/referral/admin grants.
- `referrals`, `referral_rewards`.
- `profile_impressions`, `profile_visits`.
- `commercial_jobs`, `commercial_migration_ledger`, `commercial_audit_logs`.

Additive/changed functions include:

- `can_purchase_boost`, `boost_weight_for_user`, `active_candidate_count`.
- `reconcile_boost_entitlements`, `grant_boost_entitlement`.
- `create_boost_order`, `attach_paypal_order`, `finalize_boost_order`, `refund_boost_order`.
- `claim_referral_code`, `review_referral_internal`, `process_referrals_for`, `get_my_referral_dashboard`.
- `record_profile_impression`, `record_profile_visit`, `get_my_boost_dashboard`, `get_my_boost_status`.
- `get_discover_page_v3` replacement.
- `admin_get_commercial_dashboard`, `admin_get_boost_config`, `admin_update_boost_config`, `admin_set_commercial_test_account`, `run_boost_maintenance`.

Data changes:

- Retires `catalog_products.boost_30m` and its prices (`active=false`), so the old 30-minute SKU cannot compete with the fixed 7-day product.
- Seeds BOOST_7D at 199 USD minor / 168h and REFERRAL_BOOST_3D at 0 / 72h.
- Does not delete historical purchases, boost activations, referral attributions or user data.

## 2. Safety properties

- All money/entitlement mutation functions are `SECURITY DEFINER`.
- `finalize_boost_order`, `refund_boost_order`, `expire_boost_entitlements`, `run_boost_maintenance`, `grant_boost_entitlement` are **not executable by anon/authenticated**; service role only (or internal definer calls).
- User-facing RPCs scope by `auth.uid()`.
- `payment_orders` has unique `(user_id,idempotency_key)` and unique `provider_order_id`.
- `payment_transactions` has unique `(provider,provider_transaction_id)`.
- `webhook_events` has unique `(provider,event_id)`.
- `boost_entitlements` has unique `(user_id,source_type,source_id)`.
- `referrals.invited_user_id` is unique.
- `referral_rewards.referral_id` is unique.
- Impressions have unique `(viewer,profile,session)`.
- No direct authenticated table access to impressions, config, webhook or audit tables.

## 3. How to apply

### Option A — Supabase SQL Editor (recommended if no management token)

1. Open the Supabase project `stfbybkutnoqoxhqxyou` as owner.
2. SQL Editor → New query.
3. Paste the full migration file.
4. Run once.
5. Verify:
   ```sql
   select id,price_minor,currency,duration_hours from public.products order by id;
   select key,value from public.commercial_config order by key;
   select proname from pg_proc where proname in ('get_my_boost_dashboard','get_discover_page_v3','finalize_boost_order');
   ```
6. Insert the ledger row with the checksum above.
7. Run `select public.admin_get_commercial_dashboard(30);` as an admin and confirm no error.
8. Run `select public.run_boost_maintenance();` as service role and inspect `commercial_jobs`.

### Option B — GitHub workflow

`.github/workflows/apply-commercial-migration.yml` is manual and requires:
- repository secret `SUPABASE_ACCESS_TOKEN`;
- dispatch input `confirm=APPLY`.

It refuses to run if the token is missing or if the commercial tables already exist. It records the checksum in `commercial_migration_ledger`.

The secret is currently absent, so the workflow fails closed before touching the database.

## 4. Validation performed

A PGlite/PostgreSQL 17 WASM harness created the relevant stub schemas and ran the full migration. It then exercised:

- referral claim → 24h observation → 72h reward;
- paid order create → PayPal order attach → capture → 168h entitlement;
- paid boost preempts referral, pauses remaining free time;
- refund revokes paid and resumes paused referral;
- duplicate impression dedupe;
- dashboard stats;
- admin commercial dashboard;
- maintenance job.

Result: `FUNCTIONAL_OK`. This proves SQL logic and syntax in a PostgreSQL-compatible engine, **not** that the migration has been applied to the production Supabase database.

## 5. Rollback

The migration is additive, but it updates two `catalog_products` rows to inactive and replaces `get_discover_page_v3` / `get_my_boost_status`.

Safe rollback:
1. Restore the previous definitions:
   - `get_discover_page_v3` from `supabase/migrations/032_growth_random_match.sql`;
   - `get_my_boost_status` from the same file.
2. Re-activate the legacy SKU only if the business explicitly wants the old product back:
   ```sql
   update public.catalog_products set active=true where id='boost_30m';
   update public.catalog_prices set active=true where product_id='boost_30m';
   ```
3. Do **not** drop `payment_orders`, `boost_entitlements` or `referrals` if they contain real transactions; retain them for audit.
4. Revoke/disable the new commercial routes or redeploy the previous application commit.
5. Take a database backup before applying or rolling back.

## 6. Required verification after apply

- [ ] Products exactly 199/168 and 0/72.
- [ ] `get_discover_page_v3` returns rows and respects 40% cap.
- [ ] `create_boost_order` rejects non-eligible users.
- [ ] `finalize_boost_order` rejects wrong amount/currency/merchant.
- [ ] Duplicate webhook event cannot double-grant.
- [ ] Refund revokes and reconciles.
- [ ] Referral monthly cap enforced.
- [ ] RLS denies direct select on `profile_impressions` and `commercial_config`.
- [ ] `commercial_jobs` records a successful maintenance run.

## 20261201120000_showcase_directory_v1.sql

- Adds public_visibility/public_index_enabled/show_age/show_city/show_district, profile_favorites, profile_videos, moderation_queue, feature flags, public directory RPCs and admin moderation RPCs. Additive and idempotent; no data is deleted.
- Checksum: sha256-d13010c60f35c3769115b7da30c983cd66e28dd7c8f0f1be5674d2fca4540d3e
- Validated with PostgreSQL 17 WASM: SHOWCASE_MIGRATION_OK / SHOWCASE_FUNCTIONAL_OK.
## 20261202120000_showcase_phase2_v1.sql

- Module flags: legacy dating OFF (SWIPE/AI_MATCH/CHAT/VIDEO_CALLS), showcase ON; get_module_toggle RPC.
- Privacy defaults: show_age/show_city/show_district default false for new profiles.
- Directory publication: directory_status (pending/approved/rejected/hidden), directory_version, review triggers on profile/media/interests/video changes.
- Review-gated and privacy-correct public RPCs (directory, detail, favorites, city counts); popular sort from real impressions/visits/favorites/follows.
- Admin directory review: dmin_get_directory_queue, dmin_set_directory_status (admin-guarded, audited).
- Checksum: sha256-d48b660df9a234a9cb63afbb49d1d7aecf3408eb2e4a324367c3f11df2c1c16e
- Validated in PostgreSQL 17 WASM: PHASE2_MIGRATION_OK / PHASE2_FUNCTIONAL_OK (toggles, review gate, edit→pending re-review, counts privacy).
- Storage signed URLs: this project's storage schema has no SQL `storage.create_signed_url`, so the SQL helpers (`sign_profile_photo`, `sign_profile_video`, `public_profile_photo_url`) return raw storage paths and the application layer signs them through the storage API with the viewer's own credentials (anon or authenticated). Anonymous visitors can only sign approved/eligible photos (or approved videos) of active profiles with `public_visibility='public'` and `directory_status='approved'` via the `profile_photos_anon_select_approved` / `profile_videos_anon_select_approved` storage policies; the check runs through the SECURITY DEFINER helper `can_anon_view_approved_media(bucket,path)` because anon has no column privileges on the media tables. Nothing else is readable by anon.
- Owner-updatable visibility: profiles uses column-level grants (no table-level UPDATE for authenticated), so the migration grants `update(public_visibility, public_index_enabled, show_age, show_city, show_district)` to authenticated; admin-owned columns (directory_status, directory_version, directory_reviewed_at, status, verification_badge, profile_completion) stay outside any user grant.
## Manual application & migration history

- One-paste bundle: supabase/production-apply-all.sql (ordered, idempotent). At the end it inserts the three versions into supabase_migrations.schema_migrations when that table exists, so a future Supabase CLI db push will not re-run the same migrations.
- Rollback: supabase/production-rollback.sql removes only the new showcase/commercial objects (RPCs, profile_favorites, profile_videos, moderation_queue, profile visibility columns, profile-videos bucket). Commercial money tables (products, payment_orders, transactions, entitlements, referrals, impressions) are intentionally NOT dropped by the rollback script; revenue history must never be deleted by an automated script.