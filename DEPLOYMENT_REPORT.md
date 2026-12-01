# Deployment Report

**Date:** 2026-11-30 (America/Lima)
**Production URL:** `https://citafuego.com`
**Current production commit:** `da27009aae72` (verified via `/api/health`, environment `production`)

## 1. What is deployed

Merged PR #117 and the production deploy workflow completed successfully at 22:03 UTC:

- provenance gate, secret scan, lint, typecheck, 371 tests, production build;
- Vercel production deployment with alias/domain checks;
- full public + protected smoke on the live site (passed).

The deployed iteration includes:

- personal-profile showcase directory (`/explorar`, `/perfiles-destacados`, `/ciudades`);
- city/district pages (`/lima`, `/lima/[distrito]`, `/arequipa`, `/cusco`, `/trujillo`, `/{city}/[distrito]`, `/crear-perfil`, `/ayuda`);
- public profile route `/perfil/[handle]` (guest + authenticated), visibility opt-ins, favorites (`/favoritos`);
- moderation queue schema and admin RPCs;
- bottom nav Inicio / Explorar / Favoritos / Mi perfil;
- earlier commercial/boost/referral code and legal/SEO pages;
- `/citas` route conflict fix: `/citas` now redirects to login instead of `/peru`.

## 2. Verified on production right now

- `/api/health` → 200, version `da27009aae72`, environment `production`.
- Production smoke (e2e/production-smoke.mjs): **passed** — 69 sitemap targets 200 on the canonical origin, no private URL leaks, protected routes redirect to `/iniciar-sesion`, account auth ready, moderation provider ready.
- New public routes return 200: `/explorar`, `/perfiles-destacados`, `/ciudades`, `/lima`, `/arequipa`, `/cusco`, `/trujillo`, `/ayuda`; `/crear-perfil` → 307 `/registro`.
- `/api/profiles/public` returns `{"profiles":[]}` because the showcase RPC does not exist in the production DB yet (see blockers); the UI renders a true empty state instead of fake profiles.
- `/api/payments/yape/readiness` → configured:false (channel honestly closed).
- `/api/auth/readiness` → `account:true`, `google:false`.

## 3. Not applied to production

- Database migrations `20261130190000_...` (commercial) and `20261201120000_...` (showcase) are validated but **not executed** on the production Supabase project. No Supabase Management token or DB password is available in this environment.
- PayPal credentials, Google OAuth provider, Search Console, GA4 and Yape merchant credentials are still external blockers (see `BLOCKERS.md`).

## 4. History

- Earlier production `c96d154` had a temporary `/citas` → `/peru` redirect. The fix landed on `main` and was blocked for hours by Vercel's 100/day API deployment quota; the quota freed this afternoon and the deploy above shipped the fix.
- A preview-alias experiment was tested and rejected (preview env lacks production auth config). It was reverted; no user, payment or database data was changed by it.

## 5. Rollback

- `backup/pre-showcase-20261130` (pre-iteration main `b459ceb`) exists on GitHub as the rollback branch.
- Production can be rolled back to the previous deployment through the Vercel dashboard/API.
- Database migrations are additive and idempotent; rolling back code does not drop commercial tables.

## Phase 2 deploy (2026-11-30 23:10Z)

- Production now serves f5e68846ffa9 (phase-2 merge commit), environment production.
- Live production smoke PASSED: legacy APIs return 503 module_disabled, 7 legacy info routes redirect to showcase pages, protected routes redirect to login, 66 sitemap targets 200, account auth and moderation ready.
- main is 0dac5e7 (smoke/doc updates only).
## Phase 3 deploy (2026-11-30 23:35Z)

- Production serves 63d7ee5490bf (environment production); full production smoke passed on the live site.
- /api/profiles/public now returns 503 directory_unavailable while the production DB migrations are missing (explicit service error, no fake zero-user result); /explorar shows the explicit unavailable state.
- Grid/list toggle, fullscreen lightbox, share button and profile videos are live.
- Supabase SQL editor opened for the owner; one-paste bundle supabase/production-apply-all.sql committed with owner steps in BLOCKERS.md.
## Phase 4 (2026-12-01 00:05Z)

- Merged to main (a726b4b): profile video upload flow (private profile-videos bucket + owner/admin storage policies), /api/profile/videos with honest db_unavailable errors, admin pending-videos review RPC and section, refreshed one-paste bundle + checksums.
- Production deploy blocked again by the Vercel daily API deployment quota (402, reset 2026-12-01 16:05Z). resume-commercial-deploy.yml will deploy main automatically at 17:10Z. Production stays on 63d7ee5490bf and remains healthy.
- Production database migration still pending owner action in the Supabase SQL editor (bundle supabase/production-apply-all.sql).
## Quota & auto-deploy update (2026-12-01)

- The Vercel 402 reported a rolling reset at 2026-12-02 00:05:41Z. resume-commercial-deploy.yml now also runs at 00:15Z and 12:20Z daily (in addition to manual dispatch), so the merged phase-4 code (a726b4b) deploys automatically right after the reset without any manual action.
## V1.0 MVP (2026-12-01)

- RELEASE_PLAN.md created: V1.0 basic free operation is the only release scope; V1.1–V1.3 modules stay server-closed via feature flags (VIDEO_UPLOAD_ENABLED / PAID_BOOST_ENABLED / REFERRAL_BOOST_ENABLED default false) with API gates; /admin/features shows real module status.
- main: 116dfa03. Production still 63d7ee5490bf (Vercel rolling quota resets 2026-12-02 00:05Z; resume workflow deploys at 00:15Z/12:20Z).
- V1.0 opens to real users only after: production DB migration (owner runs supabase/production-apply-all.sql) + isolated-account acceptance passes.