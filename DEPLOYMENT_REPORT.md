# Deployment Report

**Date:** 2026-11-30
**Production URL:** `https://citafuego.com`
**Decision:** code is ready for a controlled merge; commercial database and payment activation remain blocked.

## 1. Deployment pipeline repair

At audit start, the latest recorded Production deploy runs had failed:

- a direct `main` CNAME commit was not associated with a merged PR (the main-integrity gate correctly blocked it);
- the CI lint gate was failing on legacy static JS warnings;
- `next` was floating on `^16.2.12`, allowing an install-time version change during browser acceptance.

Fixes merged in PR #99 and PR #100:

- pinned `next` and `eslint-config-next` to `16.3.1`;
- isolated legacy static JS warnings with scoped ESLint directives;
- removed the unused click event variable;
- added a read-only production audit workflow;
- added a names-only Vercel environment inventory;
- production deploy completed successfully for merge commit `a648be0a84d6` and `https://citafuego.com/api/health` returned 200 with that version.

## 2. Current code state

- Branch: `feat/commercial-boost-referrals`
- Implementation commit: `15b4e99fb49e100cf0f3a4e5328c1a551b81b0a`
- Additional Google/SEO/docs changes are on top of that commit.
- `npm run lint`: pass
- `npm run typecheck`: pass
- `npm test`: 371 pass / 0 fail
- `npm run build`: pass
- Local production smoke: pass for the routes in `TEST_REPORT.md`.

## 3. Production database

**Not applied.** The migration workflow requires `SUPABASE_ACCESS_TOKEN`, which is not present in GitHub secrets or locally. The production application currently does not have the commercial tables/RPCs.

Until applied:
- `/boost` shows the product but the purchase remains disabled when PayPal is not configured;
- `/me/boost` shows a configuration-pending message;
- `/invitar` shows a configuration-pending message;
- `/admin/revenue` shows the migration-pending notice;
- impression API returns 503 migration_pending and the client ignores it;
- no charge/entitlement can be created.

Apply via Supabase SQL Editor or the manual workflow after adding the token. See `DATABASE_MIGRATION.md`.

## 4. PayPal

**Not configured.** `GET /api/payments/paypal/readiness` returns all false. The buy button stays disabled. No live or sandbox transaction was executed.

The public NCP page `https://www.paypal.com/ncp/payment/R32FDGJCJL2TW` was observed as US$1.99 one-time with PayPal/Apple Pay/card and no Google Pay. It is not automatically wired because it cannot bind the CitaFuego user/order or provide server-side verification.

## 5. Google ecosystem

- Google OAuth code exists and is readiness-gated; production readiness is `google:false`.
- Google Cloud OAuth client, consent screen and Supabase provider are not configured in this workspace.
- Search Console is not verified; sitemap not submitted.
- GA4 measurement ID and Data API are not configured; analytics code is consent-gated and inactive.
- Google Pay is closed; merchant eligibility is not verified.

## 6. Deployment gates

- [ ] Commercial migration applied and verified.
- [ ] PayPal sandbox E2E passed.
- [ ] Two isolated adult test accounts created; no production real-user pool contamination.
- [ ] Google provider enabled and tested.
- [ ] GSC verified and sitemap submitted.
- [ ] GA4 measurement ID configured and consent verified.
- [ ] Legal operator identity/RUC/address/complaint channel supplied.
- [ ] Final production smoke and payment checks completed.

## 7. Production verification still required after deploy

1. `GET https://citafuego.com/api/health` → 200 and new version.
2. `/`, `/peru`, `/callao`, `/lima`, `/boost`, `/invite`, legal pages → 200.
3. `/citas/peru` → 308 `/peru`; `/citas/lima` → 308 `/lima`.
4. `/me/boost` and `/admin/search` → login redirect when unauthenticated.
5. `sitemap.xml` includes new public pages and excludes private pages.
6. `robots.txt` disallows `/me/` and `/invitar/`.
7. No commercial data is displayed until the DB migration is applied.

## 8. Rollback

- Revert the application to the previous production commit if the public site regresses.
- Do not drop commercial tables if they contain payments; keep audit rows.
- Restore `get_discover_page_v3` / `get_my_boost_status` from `032_growth_random_match.sql` if a full DB rollback is required.
- See `DATABASE_MIGRATION.md` and `docs/12-ROLLBACK.md`.
