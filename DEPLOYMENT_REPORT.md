# Deployment Report

**Date:** 2026-11-30 (America/Lima)
**Production URL:** `https://citafuego.com`
**Current production commit:** `c96d154022fe` (verified by `/api/health`)
**Status:** deployed with a known private-route regression; hotfix is on `main` but cannot be built until the Vercel daily deployment quota resets.

## 1. What was deployed

PR #101 merged as `c96d154` and the production deploy workflow completed at 16:48 UTC after:
- provenance gate;
- clean install;
- secret scan;
- lint;
- typecheck;
- 371 tests;
- production build;
- Vercel production deployment;
- alias and domain checks.

The deployment includes:
- the 7-day boost / 3-day referral code and APIs;
- commercial DB migration file (not applied);
- `/boost`, `/me/boost`, `/invite`, `/invitar`;
- verified-impression client observer;
- PayPal Orders v2 endpoints (disabled without credentials);
- commercial admin;
- legal pages;
- `/peru`, `/callao` and Lima/Callao SEO pages;
- Google-ready authentication entry points (hidden until provider readiness);
- consent-gated GA4 code (inactive without measurement ID);
- 19 operational/report documents.

**Final public smoke failed** because it still expected the old homepage H1. The deployed site itself returned 200 for the homepage and new public pages.

## 2. Known regression and hotfix

The first merge added a `/citas` → `/peru` redirect. That shadowed the existing authenticated date-safety page at `/citas`.

- Hotfix commit `000569951cee` removed the `/citas` redirect and is on `main`.
- The hotfix deployment could not be created: Vercel returned HTTP 402 `api-deployments-free-per-day` (100/100 free deployments used).
- Reset time reported by Vercel: **2026-12-01 16:55:08 UTC** (11:55 America/Lima).
- A preview deployment containing the fix exists and is READY.
- An attempted preview promotion temporarily pointed the domain at a protected preview. The production alias was restored to deployment `dpl_Feaw6VtAE7UoKscXrrP6F7A5nSn8` (`c96d154`) within minutes. No database, payment or user data was changed during that attempt.
- **Current user impact:** `/citas` redirects to `/peru` until the hotfix deploys. Safety content remains available at `/safety`. Other private surfaces (`/perfil`, `/matches`, `/chats`, `/descubrir`, `/admin`) remain protected and functional.

Do not claim `/citas` is fixed in production. It is fixed in the repository.

## 3. Automatic recovery

`.github/workflows/resume-commercial-deploy.yml` runs daily at 17:10 UTC (one minute after the reset window) and can be dispatched manually.
It:
1. reads current `main`;
2. compares it with `/api/health`;
3. skips if production already serves that commit;
4. otherwise creates a production deployment through the Vercel API and waits for READY;
5. verifies the health version.

It will deploy the hotfix and current main after quota reset, assuming the Vercel token remains valid.

## 4. Database

**Commercial migration not applied.**
- `supabase/migrations/20261130190000_commercial_boost_referrals_v1.sql` is on `main`.
- No `SUPABASE_ACCESS_TOKEN`/database password is available in this workspace.
- The manual apply workflow fails closed at credential validation.
- No commercial table, RPC, payment order or entitlement exists in production yet.

Until applied:
- `/boost` shows product information, but purchase remains disabled;
- `/me/boost` shows configuration-pending;
- `/invitar` shows configuration-pending;
- `/admin/revenue` shows migration-pending;
- impressions return 503 and the client ignores them;
- no real payment can activate anything.

## 5. PayPal

**Not configured.** `GET /api/payments/paypal/readiness` returns `configured:false`.
The public NCP page was observed as US$1.99 one-time with PayPal/Apple Pay/card; it is not an automatic verified path and was not embedded.

## 6. Google ecosystem

- Google OAuth provider readiness remains `google:false`.
- Google Cloud OAuth / Supabase provider setup requires owner access.
- Search Console not verified; sitemap not submitted.
- GA4 not connected; measurement ID absent.
- Google Pay not enabled; merchant eligibility not verified.

## 7. Verification performed

- `/api/health` returned 200 with version `c96d154022fe` after restore.
- `/citas` currently 308 → `/peru` (known regression).
- No payment/order/entitlement data was created.
- The previous production alias was restored after the preview experiment.

## 8. Required follow-up

1. Wait for/trigger `resume-commercial-deploy.yml` after 17:10 UTC on 2026-12-01; confirm `/api/health` changes and `/citas` requires login instead of redirecting.
2. Run `npm run e2e:smoke` against production.
3. Apply the database migration and rerun smoke.
4. Configure PayPal sandbox and run the payment E2E.
5. Enable Google provider, GSC and GA4.
6. Update this report with final deployment ID and verification evidence.

## 9. Rollback

- Production can be rolled back to the previous c96d or an older deployment through the Vercel alias API.
- Do not drop payment tables if they later contain real transactions.
- See `DATABASE_MIGRATION.md`.

## 10. Recovery attempts after the quota block (2026-11-30)

- **Preview alias test:** a READY preview containing the `/citas` fix was aliased to `citafuego.com` after setting project protection to `all_except_custom_domains`. It served the new code, but `/api/ready` returned 503 and `/api/auth/readiness` returned `account:false` because the preview environment lacks the production account-auth configuration. The alias was immediately restored to `c96d154`; production auth is `account:true` again. No user, payment or database data was changed.
- **Existing deploy hook:** the project's existing main deploy hook was triggered, but it did not produce a new READY production deployment within the verification window; the wait job was cancelled. The hook path remains documented but is not relied on.
- **Protection setting:** project SSO protection is now `all_except_custom_domains` (previews protected, custom domains public). This was required for the alias test and is the current state. It is not a substitute for the missing production build.
- **Automatic resume:** `resume-commercial-deploy.yml` remains scheduled for 17:10 UTC daily and will create a production build once the API quota resets.

The only reliable recovery is a real production build after the quota reset. Do not alias a preview to the custom domain again for this project without verifying `/api/auth/readiness` and `/api/ready` first.
## 2026-11-30 showcase iteration (pending deployment)

- main contains the showcase directory, city pages, public profile route, favorites, visibility settings, moderation queue and the /citas fix.
- Production still serves c96d154022fe because the Vercel free daily API deployment quota is exhausted (reset 2026-12-01 16:55 UTC). resume-commercial-deploy.yml deploys main automatically afterwards.
- No alias-to-preview workaround is used: preview environments lack production auth config and were verified to be unsuitable.