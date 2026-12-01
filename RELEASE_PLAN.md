# Release Plan — CitaFuego MVP and iterative releases

Status legend: ⬜ 未开发 · ✅ 开发完成 · 🧪 测试通过 · 🚀 已部署 · ✔️ 生产验收通过 · 🌐 已向真实用户开放 · 🔒 外部授权阻塞

## V1.0 — Basic free operation (MVP)

| Feature | Status |
|---|---|
| Homepage (directory-first) | ✅🧪🚀 (prod 63d7ee54) |
| Email register/login (account auth) | ✅🧪🚀 (account:true) |
| Adult age gate | ✅🧪🚀 |
| Profile create/edit | ✅🧪🚀 |
| Photo upload + review | ✅🧪🚀 |
| Admin content review | ✅🧪 (directory/video queues need DB) |
| User-authorized public profile | ✅🧪 (visibility settings live) |
| Public profile page /perfil/[handle] | ✅🧪🚀 |
| City & district directory | ✅🧪🚀 (real data needs DB) |
| Basic search/filter | ✅🧪🚀 (real data needs DB) |
| Report / ban / hide / delete | ✅🧪🚀 (existing flows; directory gating needs DB) |
| Privacy protection | ✅🧪🚀 (defaults closed; region-leak fixes in code) |
| Community rules / privacy policy / operator info | 🚀 rules+privacy live · 🔒 real operator data missing |
| Production database migration | ✅🧪🚀 (production-apply-all.sql applied 2026-12-01; commercial + showcase v1 + phase2; history synced) |
| Email registration (OTP + verification) | ✅🧪🚀 (DB flag EMAIL_REGISTRATION_ENABLED controls API + UI; SMTP delivery verified) |

**V1.0 acceptance (production, isolated accounts, 2026-12-01):** register/age gate, login, profile creation + activation, photo upload + moderation, admin review, public opt-in, directory + city search, anonymous signed photos, public profile page, edit→re-review, hide, report, ban, deletion request, DB permission checks, mobile/desktop — all ✔. Email OTP code-verification run is retried after the built-in mailer hourly quota window; the server-side flag gate is verified.

**V1.0 opens to real users** with: free registration (account + verified email), the review-gated public directory, and all paid/Google/video modules server-closed via flags. Launch checks that remain external (do not block free use): custom SMTP for email scale, Google OAuth provider, GSC/GA4, legal operator data before any charging.

## V1.1 — UX improvements (module-gated, OFF until accepted)

Google login 🔒 · video upload ✅🧪 (gated VIDEO_UPLOAD_ENABLED=false) · album management ✅🧪 (photos live; video gallery pending flag) · favorites/follows ✅🧪🚀 (data layer needs DB) · profile share ✅🧪🚀 · multi-filter search ✅🧪🚀 · mobile optimization ✅🧪🚀 · notifications ✅🧪 (existing) · profile completion ✅🧪🚀.

## V1.2 — Growth (module-gated, OFF until V1.0 stable)

Search Console 🔒 · GA4 🔒 · SEO/GEO ✅🧪🚀 (no index data) · national cities ✅🧪🚀 (structure) · referral 72h ✅🧪 (gated REFERRAL_BOOST_ENABLED=false, needs DB) · real visit/impression stats ✅🧪 (needs DB) · social media compliance content ⬜ (manual copy only) · growth analytics 🔒 (needs GA4/DB). Target: 100 real registrations, 50 approved profiles (not claimed as achieved).

## V1.3 — Commercialization (OFF until eligibility + fulfillment verified)

PayPal US$1.99 ✅🧪 (gated PAID_BOOST_ENABLED=false; no credentials) · Yape S/6.99 🔒 · 168h boost ✅🧪 (needs DB) · one-time, no auto-renew ✅ · exposure stats ✅🧪 (needs DB) · orders/revenue admin ✅🧪 (needs DB) · refunds/reconciliation ✅🧪 (needs DB + sandbox). Real charging stays closed.

## V2.0 — Automated operations (only when real demand exists)

Moderation assist ⬜ · automated SEO checks ✅🧪 (CI) · social scheduling ⬜ · growth analytics 🔒 · ops reports ⬜ · payment anomaly monitoring ⬜ · DB backups 🔒 (Supabase plan) · health monitoring ✅🧪 (daily-health workflow).

## Release rules

1. Only accepted modules are enabled for real users; the rest stay server-closed (flags + API gates).
2. Never redeploy an identical, already-verified version.
3. Before each release: tests, DB compatibility, security checks; after: verify domain, /api/health version, core flows and logs.
4. Keep a stable rollback point (current prod 63d7ee5490bf is the rollback reference until the next accepted release).
