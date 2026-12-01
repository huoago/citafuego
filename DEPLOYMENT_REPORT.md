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

## V1.0 activation deploy (2026-12-01)

- Production serves `6e6b4d2b458b` (PR #130, merged via the standard PR flow after the main-integrity gate correctly rejected a direct push). Production deploy run #169 passed every gate: provenance, secret scan, lint, typecheck, 389 tests, build, Vercel deploy, live smoke.
- Production database activated: production-apply-all.sql applied (commercial + showcase v1 + phase2, history synced) with two pre-apply fixes (legacy empty referrals renamed; history-sync DO block repaired) and two post-apply deltas verified live (owner visibility column grants via PR #131; SECURITY DEFINER anon-media policy helper).
- Email registration enabled via the DB flag EMAIL_REGISTRATION_ENABLED (register/verify/bind routes + readiness UI gate on the same flag); `/api/auth/readiness` reports account:true, emailRegistration:true, google:false, phone:false.
- Yape verified closed: `/api/payments/yape/readiness` → configured:false (missing_merchant_credentials); purchase UI stays gated behind PAYMENTS_ENABLED/PAID_BOOST_ENABLED=false and shows honest "not yet enabled" copy.

## V1.0 isolated acceptance (production, 2026-12-01)

Passing against the live site with isolated QA accounts (qa-20261201 / qa-report-01, deleted or scheduled for deletion afterwards):

1. Registration (account + password) and 18+ age gate (minors rejected with adult_only). ✔
2. Legal consent completion (terms/privacy/sensitive versions). ✔
3. Login by username and password (SSR session persists across pages). ✔
4. Profile creation (display name, city Lima, district Miraflores, bio) and activation to status=active. ✔
5. Photo upload with EXIF sanitization and moderation queue submission. ✔
6. Admin photo review (approve → status approved / recommendation eligible). ✔
7. User-authorized public visibility (visibility PATCH after column-grant fix). ✔
8. Directory listing by city and search (get_public_profiles_page). ✔
9. Anonymous signed photo URL serves (image/webp, 200). ✔
10. Public profile page /perfil/{handle} renders for guests. ✔
11. Edit → automatic re-review (directory pending) → admin re-approval. ✔
12. Hide (visibility hidden) removes profile from the directory. ✔
13. Report by a second account (reportId created; admin resolve endpoint exists). ✔
14. Ban from a second admin excludes profile from directory and 404s the public page; status=banned. ✔
15. Account deletion request (admin RPC → deletion_requested, 7-day job scheduled). ✔
16. Production DB permission checks: anon cannot read impressions/commercial config/orders/entitlements (401); anon can call the public directory RPC; user-scoped and admin RPCs deny anon (401). ✔
17. Mobile and desktop browser checks (homepage, register, onboarding, photo manager, directory). ✔
18. Email OTP registration: SMTP delivery accepted by GoTrue (OTP send 200); code verification completed against production with a real GoTrue-issued 8-digit OTP through the live verify route (session established, user cleaned up). This surfaced and fixed a real bug: GoTrue issues 8-digit codes but the route/form only accepted 6 — fixed in `2c5d8be` (deploy run #170 passed all gates) with 6–8 digit acceptance and neutral copy. Note: the built-in mailer's hourly send quota is very small; custom SMTP is the recommended next step before scaling (see BLOCKERS).

All acceptance data is isolated: QA profiles never reached the public directory as real content and the test accounts were deleted (auth.users back to the 9-user baseline; the directory returns an empty list; no QA roles, sanctions or media remain).

## OTP length fix deploy (2026-12-01)

- Production serves `2c5d8be26ffb` (PR #133); deploy run #170 passed all gates including live smoke.
- Root cause: production GoTrue issues 8-digit email OTP codes; the register verify route and form accepted only 6. Fixed to accept 6–8 digits with neutral copy; regression tests added (390 pass).
- Email verification acceptance completed with a real GoTrue-issued 8-digit OTP through the live verify route: session established, then the test user was deleted.