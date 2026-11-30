# Security Review — Commercial + Google Ecosystem Changes

**Date:** 2026-11-30
**Scope:** new boost/referral/payment/impression/Google surfaces.

## 1. Authentication and authorization

- User RPCs scope by `auth.uid()`; no client-supplied user ID is trusted for entitlement ownership.
- Payment order creation checks the authenticated user and eligibility.
- Capture/refund/finalize/expire/maintenance functions are service-role only and cannot be called by a browser.
- Admin RPCs use `admin_has_any_role` and role-specific allowlists.
- Admin revenue/search pages use `requireAdmin`.
- Google OAuth uses Supabase Auth state/PKCE; the callback verifies the session and preserves the adult/legal gate.
- `next` redirects reject `//` and non-local destinations.
- Google login cannot mark a user as 18+, verified or photo-approved.
- Account linking policy remains an owner decision; no silent merge logic was added.

## 2. Payment integrity

- Amount fixed at 199 minor units/USD; product duration fixed at 168 hours.
- PayPal order, capture and merchant IDs verified server-side.
- Webhook signatures verified with the configured webhook ID; event IDs unique.
- Capture/refund RPCs are idempotent; duplicate webhook cannot double-grant.
- Front-end redirect, URL parameters and screenshots cannot activate an entitlement.
- Refund/chargeback revokes the source entitlement and reconciles the queue.
- Live mode fails closed unless explicitly approved.
- No card data is stored.

## 3. Row-level security

New tables with RLS:
- public product catalog read;
- self-only payment order/entitlement/referral read;
- explicit deny policies for config, webhooks, impressions, visits, jobs, audit and migration ledger;
- no direct authenticated inserts/updates for commercial tables;
- all mutations through scoped/service-role RPCs.

## 4. Impressions and privacy

- Valid impression requires 50% visibility, 1 second, authenticated viewer, active target, reciprocal visibility, no self, no staff, no test account and session dedupe.
- No precise coordinates are stored in impression/visit tables.
- Stats are aggregate; the owner does not see viewer identities.
- No private chat content is read for analytics or marketing.
- GA4 payload excludes names, emails, phones, chat, precise location, orientation and private preferences; analytics requires consent.

## 5. Referral abuse

- Self-referral blocked.
- Invited user unique.
- 24-hour observation.
- Adult, active, approved photo, profile ≥80, verified identity/email/phone, real like or sent message.
- Monthly cap (5), 30-day activation window.
- Shared device is a fraud signal; same IP alone is not used as an automatic ban.
- Rejections are reviewable/appealable through human support; no automatic permanent ban from this feature.

## 6. Google ecosystem

- Google OAuth requests only `openid email profile`.
- No Google access token is persisted by CitaFuego.
- Google Pay is not exposed until merchant eligibility is verified.
- Search Console verification token is public by design; no API private key is committed.
- GA4 measurement ID is public; service-account private keys are server-only.

## 7. Remaining risks / blockers

1. **Database migration not applied** — all new tables/functions are absent in production.
2. **PayPal credentials absent** — no real capture or webhook test.
3. **Supabase Management token absent** — no database audit/migration from this workspace.
4. **Legal operator identity missing** — refunds, complaint book and formal contact cannot be fully compliant.
5. **Google login provider disabled** — no real Google OAuth test.
6. **GSC/GA4 not connected** — no search/analytics data.
7. **Google Pay not eligible** — no production button.
8. **No independent penetration test** of the new endpoints. The code follows existing patterns and contract tests, but a security review by a second engineer is recommended before live money.
9. **Static PayPal NCP link cannot bind users/orders**; it must not auto-grant.
10. **No cron secret/service role in Vercel** — the scheduled endpoint will return 503 until configured.

## 8. Pre-live checklist

- [ ] Apply migration and run security-definer/RLS checks.
- [ ] Confirm `anon` cannot execute service functions.
- [ ] Confirm direct select on `profile_impressions` is denied.
- [ ] PayPal sandbox capture/refund/duplicate tests.
- [ ] Google provider test with a non-admin adult account.
- [ ] Verify no PII in GA4 DebugView.
- [ ] Confirm `/me`, `/invitar`, `/admin`, `/api` are noindex and auth-protected.
- [ ] Confirm operator/legal data and support channel.
- [ ] Back up database and record rollback.
