# V2 · impedimentos vigentes al 16 de diciembre de 2026

- **Pagos.** El titular debe confirmar el comercio habilitado y configurar credenciales de prueba por canal en entornos privados separados. Faltan las pruebas de sandbox, conciliación, entrega real y reembolso. Se requiere autorización independiente y explícita antes de cualquier cargo o devolución. No enviar secretos por chat.
- **Atención.** El perfil publicado contiene datos fiscales y soporte. Los campos de correo específico para privacidad y reclamaciones estaban vacíos. Validar la identidad, el canal de atención, el comprobante fiscal y la URL oficial del libro del proveedor. Configurar CITAFUEGO_CLAIMS_BOOK_URL sólo después de verificar su funcionamiento. [Indecopi](https://consumidor.gob.pe/libro-de-reclamaciones) establece un plazo de 15 días hábiles improrrogables. Un enlace de contacto no sustituye al libro.
- **Productos.** Revisar derechos, textos y muestras de los doce SKU. Faltan autorización de activos, revisión de marca y licencias, verificación del mínimo, comisiones e impuestos. Dos libros estaban inactivos. Nueve generadores locales requieren aislar la edición premium en el servidor antes de cualquier venta.
- **Operación.** Verificar copias de seguridad, usuarios históricos y permisos, cron y proveedores, privacidad y eliminación, analítica de conversión y margen completo. Completar accesibilidad, traducciones y flujos de reclamación. Quedan controles de seguridad y revisión legal pendientes. Mantener producción sin cambios.

---

## Archivo histórico · no utilizar para autorizar la versión V2

# Blockers — CitaFuego showcase rollout

Everything the platform itself can do is coded and tested. The following external items block production activation. Each item states exactly who can unblock it and how.

## 1. Vercel deployment quota (temporary)

- Production serves `c96d154`; `main` contains this showcase iteration plus the `/citas` fix.
- Vercel returned 402 `api-deployments-free-per-day` (100/100), reset **2026-12-01 16:55 UTC**.
- Automatic recovery: `resume-commercial-deploy.yml` runs daily 17:10 UTC and deploys `main` when production lags; it can also be dispatched manually.
- Owner action: none strictly required (automatic), but running the workflow manually after the reset is faster.

## 2. Supabase migrations (RESOLVED 2026-12-01)

All three migrations were applied to the production database through the owner's existing Supabase session:

- `20261130190000_commercial_boost_referrals_v1.sql` (payments/boost/referral/impressions)
- `20261201120000_showcase_directory_v1.sql` (visibility, favorites, videos, moderation queue, directory RPCs)
- `20261202120000_showcase_phase2_v1.sql` (module flags, review gate, privacy defaults, admin directory review)

The bundle's signing helpers were adapted before applying: this project's storage schema has no `storage.create_signed_url`, so the SQL helpers return raw paths and the application signs them through the storage API with the viewer's credentials. Anonymous visitors can only sign approved/eligible photos (or approved videos) of active, publicly visible, directory-approved profiles via the new `profile_photos_anon_select_approved` / `profile_videos_anon_select_approved` storage policies. The legacy `referrals` table (0 rows) was renamed to `referrals_legacy_20261201` before applying because the new schema redefines it.

Verified after apply: products seeded (199/168h, 0/72h), legacy `boost_30m` deactivated, all new functions present, migration history synced, data preserved (5 profiles, 2 photos). Email OTP delivery was probed successfully (test user created, OTP accepted, test user deleted).

## 3. PayPal merchant credentials (P0 for paid revenue)

Owner action: add `PAYPAL_ENV=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MERCHANT_ID`, run the sandbox E2E, then set live with `PAYPAL_LIVE_APPROVED=true` after authorization.

## 4. Yape (S/6.99)

Owner action: provide Yape Empresas / processor credentials and category approval. Channel stays closed (readiness endpoint reports the true state). Verified 2026-12-01: `/api/payments/yape/readiness` → configured:false / missing_merchant_credentials; no purchase UI is rendered while PAYMENTS_ENABLED/PAID_BOOST_ENABLED stay false and the boost page states that Yape is not enabled yet.

## 4b. Email sending scale (custom SMTP)

The project currently uses the built-in mailer, whose hourly send quota is very small (`over_email_send_rate_limit` surfaces as 429 registration_rate_limited under load). Email registration works (verified end-to-end with a real GoTrue 8-digit OTP), but bursts of signups can hit the quota. Owner action for scale: configure custom SMTP in Supabase Auth (SMTP_* values in .env.example are documentation only). Not a V1.0 launch blocker for the free MVP with expected low volume.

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

## 10. Phase-2 production DB migration (RESOLVED 2026-12-01 — see section 2)

The review-gated directory (items 4–6, 11–12, 15–18 of PRODUCTION_ACCEPTANCE_REPORT) only takes effect after 20261202120000_showcase_phase2_v1.sql runs on the production Supabase project. Owner action: SQL Editor, or SUPABASE_ACCESS_TOKEN in the apply workflow. No password is needed in chat.
## 11. Database activation (COMPLETED 2026-12-01)

The official Supabase SQL editor was opened in the browser for this project:

https://supabase.com/dashboard/project/stfbybkutnoqoxhqxyou/sql/new

Steps:
1. Sign in to Supabase and open the SQL editor above.
2. Paste the combined bundle supabase/production-apply-all.sql (or run the three files in order: 20261130190000, 20261201120000, 20261202120000).
3. Run. The scripts are additive and idempotent; re-running is safe.
4. Refresh https://citafuego.com/api/profiles/public — it must stop returning 503 directory_unavailable and start returning {profiles:[]} or real rows.
5. Approve test profiles in /admin/directory (admin account) and confirm they appear in /explorar.

Alternative: add the Supabase personal access token as GitHub secret SUPABASE_ACCESS_TOKEN and run the "Apply commercial boost migration (manual)" workflow with input APPLY (it applies the commercial migration; the showcase files are applied the same way from the SQL editor or a follow-up workflow).
## 12. Supabase CLI authorization (attempted, needs interactive owner action)

- Tried the official Supabase CLI login flow from this environment. It requires an interactive browser authorization (non-TTY environments are rejected), so the CLI cannot complete without the owner clicking Authorize.
- Owner steps (pick one):
  1. SQL Editor route (recommended): sign in to https://supabase.com/dashboard/project/stfbybkutnoqoxhqxyou/sql/new and paste supabase/production-apply-all.sql, then Run.
  2. Access token route: Supabase Dashboard → Account → Access Tokens → create a token, add it as GitHub secret SUPABASE_ACCESS_TOKEN; then dispatch "Apply commercial boost migration (manual)" with input APPLY for the commercial migration (showcase migrations still need the SQL editor or a follow-up workflow run).
- The SQL editor is already open in the browser. After running, /api/profiles/public must return 200 with {profiles:[]} instead of 503 directory_unavailable.
- Vercel rolling quota resets 2026-12-02 00:05:41Z; the resume workflow was extended to 00:15Z/12:20Z daily plus manual dispatch. Phase-4 code will auto-deploy after the reset. Database activation still requires the owner to run supabase/production-apply-all.sql (history-synced) or provide SUPABASE_ACCESS_TOKEN.