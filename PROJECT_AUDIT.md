# CitaFuego — Project Audit

**Audit date:** 2026-11-30 (America/Lima)
**Repository:** `https://github.com/huoago/citafuego`
**Production:** `https://citafuego.com`
**Audit branch:** `feat/commercial-boost-referrals`

## 1. What was inspected

- The GitHub repository, branches, tags and production workflow history.
- The Next.js 16 / React 19 application in `src/`.
- Supabase migrations in `supabase/migrations/` (107 files at audit start).
- Auth, discovery, matching, chat, moderation, admin, SEO and legal surfaces.
- The live production site, health endpoint, auth readiness and public routes.
- The previous 1.99 USD “Boost 30 minutos” and seven-day referral implementation.
- The existing PayPal/Segpay payment adapters and the current feature flags.
- GitHub Actions: production deploy, main-integrity, CI, SEO and daily health.
- Local tooling for SQL validation (PGlite/PostgreSQL 17 WASM).

## 2. Architecture found

| Layer | Current implementation |
|---|---|
| Frontend | Next.js 16 App Router, React 19, TypeScript, PWA service worker |
| Auth | Supabase Auth with username/password account bridge and optional email/phone/Google |
| Data | Supabase PostgreSQL with RLS and `SECURITY DEFINER` RPCs |
| Media | Supabase Storage private buckets, Sharp sanitisation, visual moderation |
| Matching | PostgreSQL discovery RPCs with reciprocal preference filters |
| Chat | Synced server messages plus isolated legacy P2P code |
| Payments | Segpay adapter for legacy store/premium; new PayPal integration added in this branch |
| Admin | `/admin` with role-based modules and audit tables |
| Hosting | Vercel project `citafuego-prod`, Alibaba Cloud DNS, GitHub Actions deployment |
| Observability | `/api/health`, `/api/ready`, daily health workflow, provider readiness |

## 3. What was already working

- Production domain, HTTPS and health checks.
- Adult (18+) registration gate, consent records and profile activation.
- Discovery, likes, matches and chat contracts.
- Photo review, report, block and sanction controls.
- Admin backoffice and role checks.
- SEO registry, robots, sitemap and public content pages.
- PostgreSQL RLS and a substantial security regression suite.

## 4. What materially conflicted with the requested business model

1. **The paid product was 30 minutes, not seven days.**
   - Old `catalog_products.boost_30m` sold 30 minutes for US$1.99 through Segpay.
   - Wording promised “30 minutos de prioridad”.
2. **The referral reward was seven days, not three.**
   - `claim_referral_reward()` granted seven days immediately on activation.
   - There was no 24-hour observation, no monthly cap and no evidence-based qualification.
3. **No unified entitlement queue.**
   - Paid credit and referral priority lived in different tables (`purchases`, `entitlement_ledger`, `boost_activations`).
   - Free time could be overwritten rather than preserved.
4. **No verified exposure events.**
   - Discovery sent `profile_impression` immediately from the client, without visibility ratio, duration, session deduplication or staff/test checks.
5. **No PayPal Orders v2 flow.**
   - The only real adapter was Segpay. There was no PayPal create/capture/webhook and no merchant/amount verification.
6. **No commercial metrics or purchase protection.**
   - No active-candidate threshold, no zero-impression fulfilment alert, no 40 % boosted-page cap.
7. **Deployment pipeline had been blocked.**
   - Main-integrity correctly rejected a direct `main` push from October.
   - CI also exposed legacy ESLint warnings and a Next.js version drift caused by an unpinned `next` range.
   - These were fixed before the commercial branch was merged (PR #99).

## 5. Production state observed (not assumed)

| Check | Result on 2026-11-30 |
|---|---|
| `GET https://citafuego.com` | HTTP 200 |
| `GET /api/health` | HTTP 200, service `citafuego`, production |
| `GET /api/ready` | HTTP 200, account auth ready |
| Google/phone/email registration flags | disabled at the public readiness endpoint |
| `/boost` before this work | authenticated 30-minute product, not public |
| `/invite` before this work | 404 |
| `/planes` | 404 on production at audit time |
| Production deploy pipeline | last recorded runs had failed at main-integrity; fixed and verified in this work |

## 6. Audit limitation: production data counts

The repository currently has **no Supabase Management API credential** (`SUPABASE_ACCESS_TOKEN`) in GitHub secrets or the local environment. A read-only audit workflow was added, but its credential gate failed. Therefore this audit does **not** claim:

- a number of real users;
- a number of active users;
- a Lima district distribution;
- revenue, orders or refunds;
- the existing real-user ratio.

Those values must be read from Supabase by the owner or by a credential-holding operator. No number in this repository should be treated as a substitute for that query.

## 7. Repository truth and safety observations

- Some historical documentation is stale (it still describes migrations through 020 and a seven-day referral).
- The legacy static `admin.html`, `js/admin.js` and localStorage auth are not the production admin; production authorization is server-side and role-based. The legacy files were left in place but lint-isolated.
- `www.citafuego.com` is normalized to the apex domain.
- Private routes have `X-Robots-Tag: noindex` and robots exclusions; new `/me` and `/invitar` surfaces were added to both.
- Public pages do not show private user data; the homepage examples remain labelled as illustrative examples.

## 8. Bottom line

The application is a real, working dating platform with a substantial safety and admin base. The requested commercial layer was **not** a configuration change; it required a new product, queue, payment lifecycle, impression model, referral review and admin analysis. That layer is implemented in this branch, but it cannot be declared live until the database migration, PayPal credentials, legal operator data and two-account end-to-end test are completed.

## 2026-11-30 showcase iteration

- Repositioned to a personal-profile showcase directory (photos, interests, lifestyle). Dating modules kept behind feature flags.
- New migration 20261201120000 (visibility controls, profile_favorites, profile_videos, moderation_queue, public directory RPCs, admin moderation RPCs). PGlite-validated: SHOWCASE_FUNCTIONAL_OK.
- New routes: /explorar (directory), /perfiles-destacados, /ciudades, /favoritos, /arequipa, /cusco, /trujillo, /crear-perfil, /ayuda; public profile moved to /perfil/[handle].
- Bottom nav: Inicio / Explorar / Favoritos / Mi perfil.
- Tests: 371 passing. Production still c96d154 until Vercel quota reset; see BLOCKERS.md.