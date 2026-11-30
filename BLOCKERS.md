# Blockers — CitaFuego showcase rollout

Everything the platform itself can do is coded and tested. The following external items block production activation. Each item states exactly who can unblock it and how.

## 1. Vercel deployment quota (temporary)

- Production serves `c96d154`; `main` contains this showcase iteration plus the `/citas` fix.
- Vercel returned 402 `api-deployments-free-per-day` (100/100), reset **2026-12-01 16:55 UTC**.
- Automatic recovery: `resume-commercial-deploy.yml` runs daily 17:10 UTC and deploys `main` when production lags; it can also be dispatched manually.
- Owner action: none strictly required (automatic), but running the workflow manually after the reset is faster.

## 2. Supabase migrations (P0)

Two additive migrations are not applied to production:

- `20261130190000_commercial_boost_referrals_v1.sql` (payments/boost/referral/impressions)
- `20261201120000_showcase_directory_v1.sql` (visibility, favorites, videos, moderation queue, directory RPCs)

Owner action: run both in Supabase SQL Editor, or provide `SUPABASE_ACCESS_TOKEN` so the manual workflow can apply them. Until then directories show true empty states and purchase buttons stay disabled.

## 3. PayPal merchant credentials (P0 for paid revenue)

Owner action: add `PAYPAL_ENV=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MERCHANT_ID`, run the sandbox E2E, then set live with `PAYPAL_LIVE_APPROVED=true` after authorization.

## 4. Yape (S/6.99)

Owner action: provide Yape Empresas / processor credentials and category approval. Channel stays closed (readiness endpoint reports the true state).

## 5. Google OAuth production test

Owner action: create Google Cloud OAuth client (scopes `openid email profile`), configure the Supabase callback, enable the Google provider in Supabase, and enable the app flag. Until then the Google buttons stay hidden and `google:false` is reported.

## 6. Google Search Console

Owner action: add `citafuego.com` as a Domain property and create the TXT record in Alibaba Cloud DNS; then submit `https://citafuego.com/sitemap.xml`. No index data exists before verification.

## 7. GA4

Owner action: create a GA4 web stream and set `NEXT_PUBLIC_GA_MEASUREMENT_ID`; optionally Data API credentials for the admin search page.

## 8. Legal operator data (P0 before real charging)

Owner action: provide operator name, RUC, registered address, responsible person, support email/phone and the Libro de Reclamaciones channel. Until provided, real charging remains blocked and the legal pages say so.

## 9. Real-money test authorization

Sandbox tests are safe to run once credentials exist. Any real charge/refund test requires explicit user authorization per task rules.

## Not blockers

- Code, unit/contract tests (371 passing), lint, typecheck, build, PGlite migration validation, SEO quality gate, and the reference-site analysis are done.
- Nothing depends on paid APIs or infrastructure upgrades.

## 10. Phase-2 production DB migration

The review-gated directory (items 4–6, 11–12, 15–18 of PRODUCTION_ACCEPTANCE_REPORT) only takes effect after 20261202120000_showcase_phase2_v1.sql runs on the production Supabase project. Owner action: SQL Editor, or SUPABASE_ACCESS_TOKEN in the apply workflow. No password is needed in chat.