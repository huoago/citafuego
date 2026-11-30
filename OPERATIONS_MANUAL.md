# Operations Manual

## 1. Production inventory

- App: `https://citafuego.com` (Vercel `citafuego-prod`)
- Repo: `huoago/citafuego`
- Database/Auth/Storage: Supabase project `stfbybkutnoqoxhqxyou`
- DNS: Alibaba Cloud DNS (per deployment workflow)
- Admin: `https://citafuego.com/admin`
- Health: `https://citafuego.com/api/health`
- Readiness: `https://citafuego.com/api/auth/readiness`
- Sitemap: `https://citafuego.com/sitemap.xml`
- Robots: `https://citafuego.com/robots.txt`

Never paste secrets into tickets, docs, commits or chat. Use the hosting/Supabase/GitHub secret stores.

## 2. Daily checks

1. `/api/health` HTTP 200.
2. `/api/ready` HTTP 200 and expected auth methods.
3. Admin → Ingresos e impulso:
   - orders today, captured, failed;
   - active entitlements, queued, zero-impression paid;
   - referral pending/fraud;
   - alerts: failed webhooks, pending orders >1h.
4. Admin → Google y SEO:
   - Search Console/GA4 readiness (currently pending);
   - sitemap/robots URLs.
5. Check `commercial_jobs` latest run:
   ```sql
   select job_name,status,started_at,finished_at,detail,error
   from public.commercial_jobs order by started_at desc limit 20;
   ```
6. Check `/admin/health` and the daily health workflow.

## 3. Scheduled maintenance

Workflow: `.github/workflows/commercial-boost-maintenance.yml`
Schedule: hourly at :15.
Auth: GitHub OIDC token with audience `citafuego-cron`, verified by `jose` against GitHub JWKS, repository + ref + event claims.
Endpoint: `POST /api/cron/commercial-boost`.

It calls `run_boost_maintenance()`:
- expire active entitlements;
- expire queued referral windows;
- reconcile queues;
- notify 24h/expired boosts;
- review pending referrals;
- write `commercial_jobs`.

Failure modes:
- `403` → token/claims problem; check workflow ref/repo/audience.
- `503 service_role_not_configured` → add `SUPABASE_SECRET_KEY` (or legacy service role key) to the production environment.
- `503 migration_pending` → apply the commercial migration.
- `500` → read `commercial_jobs.error` and the Vercel function log.

Manual run:
```bash
curl -X POST -H "Authorization: Bearer $BOOST_CRON_SECRET" \
  https://citafuego.com/api/cron/commercial-boost
```

## 4. PayPal operations

Readiness:
`GET /api/payments/paypal/readiness` → `configured`, `webhookConfigured`, `merchantConfigured`, `environment`, `livePaymentAllowed`.

Orders:
```sql
select id,user_id,product_id,provider_order_id,amount_minor,currency,status,created_at,captured_at
from public.payment_orders order by created_at desc limit 50;
```
Webhooks:
```sql
select event_id,event_type,status,signature_verified,attempts,last_error,created_at,processed_at
from public.webhook_events order by created_at desc limit 50;
```
Do:
- replay a failed webhook only after checking PayPal’s event and the order state;
- never manually mark an order captured without a real PayPal capture ID and amount/currency/merchant verification;
- use `refund_boost_order` only through the service role after PayPal confirms a refund/chargeback;
- if a duplicate capture is suspected, compare `provider_transaction_id` uniqueness before re-running.

Refund/chargeback:
1. PayPal webhook calls `refund_boost_order`.
2. Entitlement status becomes `revoked`.
3. Queue reconciles; free time resumes if applicable.
4. User receives a notification.
5. If the webhook fails, inspect the event, then call the RPC with the original capture/refund transaction ID; do not create a second transaction row.

## 5. Referral operations

Admin → Ingresos e impulso → Invitaciones.
- `pending`: waiting for the 24h observation or criteria.
- `qualified`: reward granted; 72h queued.
- `rejected`: evidence failed or deadline exceeded.
- `fraud`: shared device/antifraud rule; human review.
- `capped`: monthly cap reached.

Rules:
- 5 rewards per Lima calendar month.
- 30-day activation window.
- Paid boost runs first; free time preserved.
- Do not grant a reward because a user sent a screenshot; only use DB evidence.

Appeals: use the existing help/support path; do not expose the invited person’s identity to the inviter.

## 6. Entitlement inspection

```sql
select id,user_id,boost_type,status,priority_weight,duration_hours,
       start_at,expires_at,remaining_seconds,source_type,source_id,revoked_at
from public.boost_entitlements
where user_id = '<uuid>'
order by created_at desc;
```
Live weight is computed by `boost_weight_for_user`; do not edit weights directly in the table unless correcting a verified operational error, and audit it.

To reconcile one user:
```sql
select public.reconcile_boost_entitlements('<uuid>');
```
To revoke an entitlement for a verified refund/abuse case, prefer the service-role refund RPC or an audited admin action; do not delete rows.

## 7. Impressions and fulfilment

- A valid impression requires ≥50% visibility for ≥1 second, a real authenticated viewer, reciprocal visibility, no staff/test/self target and session dedupe.
- A paid user with zero valid impressions after 24h appears in the admin alert.
- Check:
  ```sql
  select count(*),count(distinct viewer_user_id)
  from public.profile_impressions
  where profile_user_id='<uuid>' and is_valid and occurred_at>now()-interval '24 hours';
  ```
- If the client observer is broken, fix it; do not insert impressions manually to make the dashboard look good.
- If the platform caused a sustained failure, extend or refund according to the published policy.

## 8. Admin roles

- `super_admin`: all.
- `finance`: payments, revenue, payouts.
- `analyst`: read-only metrics.
- `growth`: referral/config (limited), search/SEO.
- `seo`: search/SEO.
- `trust_safety`: moderation, verification, reports.

Every money/entitlement change must be audited in `commercial_audit_logs` / `admin_audit_log` with actor, reason and before/after.

## 9. Database backup and rollback

- Take a Supabase backup/snapshot before applying a migration.
- Apply `supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql` once.
- Rollback details: `DATABASE_MIGRATION.md`.
- Never restore a backup over live payments without reconciling orders captured after the backup.

## 10. Incident playbook

### Payment captured but no entitlement

1. Check `payment_orders.status` and `payment_transactions`.
2. Check `webhook_events` for the capture.
3. If the capture is real and amount/currency/merchant match, call `finalize_boost_order` with the original IDs (idempotent).
4. If the order is already captured but no entitlement, inspect `boost_entitlements` unique source; do not grant twice.
5. Notify the user and record the incident.

### Entitlement active but no impressions

1. Confirm user has an approved photo and active profile.
2. Check candidate density (`can_purchase_boost`).
3. Check discovery RPC logs/DB function and the client observer.
4. If platform fault, extend/refund per policy.

### Webhook signature failures

- Verify `PAYPAL_WEBHOOK_ID`.
- Check the raw body is passed unchanged to verification.
- Check cert URL host and PayPal environment.
- Do not disable verification to “make it work”.

### Cron failures

- Check workflow run and Vercel function logs.
- Check service role key presence.
- If DB function error persists, run it manually as service role and inspect `commercial_jobs`.

## 11. Secrets checklist

- `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MERCHANT_ID`
- `PAYPAL_ENV=sandbox`, `PAYPAL_LIVE_APPROVED=false` until approved
- `BOOST_CRON_SECRET` (manual fallback only)
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` (public)
- `GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL`, `GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY`, `GOOGLE_SEARCH_CONSOLE_SITE_URL` (server)
- `GOOGLE_ANALYTICS_CLIENT_EMAIL`, `GOOGLE_ANALYTICS_PRIVATE_KEY`, `GA4_PROPERTY_ID` (server)
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (public)

## 12. Current operational state

- Commercial DB migration: **not applied**.
- PayPal credentials: **not configured**.
- Google provider: **not enabled**.
- GSC/GA4: **not connected**.
- Google Pay: **not enabled**.
- Cron: code deployed only after final merge; requires service role and migration.

## Showcase directory operations (2026-11-30)

- Public APIs: GET /api/profiles/public (directory, anon-safe), POST /api/profiles/favorite (auth), PATCH /api/profiles/visibility (owner), GET /api/payments/yape/readiness.
- Admin: /admin/moderation lists the moderation_queue via admin RPC; review actions use admin_review_moderation_item (audited).
- Public routes to watch: /explorar, /ciudades, /perfiles-destacados, /favoritos, /lima, /arequipa, /cusco, /trujillo, /crear-perfil, /ayuda, /perfil/[handle].
- Profiles are indexable only when the owner sets public_index_enabled; default remains noindex-safe.