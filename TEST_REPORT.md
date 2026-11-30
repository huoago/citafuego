# Test Report

**Date:** 2026-11-30
**Environment:** Windows 11, Node 24.22.1, Next.js 16.3.1, PostgreSQL 17 WASM (PGlite)
**Branch:** `feat/commercial-boost-referrals`

## 1. Automated suite

```text
npm run lint      PASS (0 warnings, 0 errors)
npm run typecheck PASS
npm test          PASS — 371 tests, 371 passed, 0 failed
npm run build     PASS — Next.js production build
```

The suite includes the existing 355+ security/UX contracts plus new contracts for:

- product price/duration immutability;
- paid-first entitlement queue and paused free-time preservation;
- impression visibility/duration/session dedupe and staff/test exclusions;
- recommendation weights and 40% quota;
- PayPal create/capture/webhook/refund code contracts;
- referral 24h/72h/5-per-month rules;
- Google OAuth entry and readiness-gated button;
- GA4 consent and private-field exclusions;
- Search Console/GA4 admin no-data honesty;
- country/city SEO pages and private-route exclusions.

## 2. Database logic test

A PGlite/PostgreSQL 17 WASM harness created the needed stub schemas and ran the complete migration, then exercised:

1. referral claim (pending, 24h observation window);
2. manual review after observation → qualified, 72h referral entitlement;
3. create paid order → attach PayPal order → capture 199 USD;
4. paid entitlement active, referral entitlement paused with 259,199 seconds preserved;
5. refund → paid entitlement revoked, referral resumed;
6. verified impression recorded once, duplicate deduped;
7. `/me/boost` dashboard aggregate;
8. admin commercial dashboard;
9. maintenance job.

Result:

```text
MIGRATION_OK
FUNCTIONAL_OK
```

This validates SQL syntax and logic, not the production Supabase schema. The migration has **not** been applied to production.

## 3. Local production-build smoke

A local `next start` on port 3100 returned:

| URL | Result |
|---|---|
| `/` | 200 |
| `/peru` | 200 |
| `/callao` | 200 |
| `/citas/peru` | 308 → `/peru` |
| `/citas/callao` | 308 → `/callao` |
| `/citas/lima` | 308 → `/lima` |
| `/boost` | 200 |
| `/invite` | 200 |
| `/invite/ABCDEFGHIJ` | 307 → `/registro?ref=ABCDEFGHIJ` + `cf_ref` cookie |
| `/reembolsos` | 200 |
| `/cookies` | 200 |
| `/libro-de-reclamaciones` | 200 |
| `/contacto` | 200 |
| `/sitemap.xml` | 200; 61 URLs; includes `/peru`, `/callao`, `/boost`, `/invite`; excludes `/me`, `/invitar`, `/citas/*` |
| `/robots.txt` | 200; private exclusions + sitemap |
| `/admin/search` | 307 → login when unauthenticated |
| `/me/boost` | 307 → login when unauthenticated |
| `/api/cron/commercial-boost` POST without auth | 403 |
| `/api/payments/paypal/webhook` without service role | 503 fail-closed |

## 4. PayPal hosted page inspection

The public NCP page `https://www.paypal.com/ncp/payment/R32FDGJCJL2TW` was rendered with Playwright and observed as:

- US$1.99 USD;
- one-time payment;
- no automatic renewal;
- PayPal / Apple Pay / card;
- no Google Pay visible;
- no server-side per-user binding.

This is not an automated payment test. No sandbox or live transaction was executed.

## 5. Not tested / blocked

- PayPal sandbox create → approve → capture → webhook → entitlement.
- Real production database migration and RLS audit.
- Google OAuth login with a real Google account.
- Google Search Console verification, sitemap submission and indexing.
- GA4 realtime/event verification.
- Google Pay eligibility or transaction.
- Two-account production E2E (signup → profile → discovery → match → chat → purchase).
- Mobile device payment and Google login.
- Lighthouse/Core Web Vitals field measurement.
- Refund/chargeback with a real PayPal transaction.

These are **not** reported as passed. They require credentials, test accounts, merchant approval or owner authorization.

## 6. Reproduce locally

```bash
npm ci
npm run lint
npm run typecheck
npm test
NEXT_PUBLIC_SUPABASE_URL=https://stfbybkutnoqoxhqxyou.supabase.co \
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... \
NEXT_PUBLIC_APP_URL=http://127.0.0.1:3000 \
npm run build
npm run start
```

Database logic harness (outside the application test suite): `D:\AI\pgtest\validate-citafuego-commercial-migration.mjs` on the implementation workstation.

## 2026-11-30 showcase iteration

- npm run lint: PASS (0 warnings)
- npm run typecheck: PASS
- npm test: 371/371 PASS
- npm run build: PASS
- PGlite migration harness: SHOWCASE_MIGRATION_OK, SHOWCASE_FUNCTIONAL_OK (public directory, handle resolution, favorites, city counts)
- Not executed (external blockers): PayPal sandbox, Yape, Google login, GSC/GA4, production two-account E2E, mobile device QA.
- Live production smoke after the 22:03Z deploy: PASSED (public pages, sitemap integrity, protected redirects, account auth, moderation provider).