# Producción · 16 de diciembre de 2026

**NO APROBADO para cobrar.** El 16 de diciembre a las 21:12 UTC, [salud](https://citafuego.com/api/health) respondió production, versión fd8dac8ebfce. GET /api/shop/checkout/config indicó libre, sin proveedor habilitado ni SKU de venta. La raíz devolvió 200, x-vercel-cache HIT y cache-control public, max-age=0, must-revalidate. Vercel identificó igualmente fd8dac8 como producción. No se invalidaron cachés ni se promocionó Preview. El cambio de Service Worker v4 sólo se comprobó en la rama.

Antes de cualquier promoción, revisar el estado de PR 267 y la copia de seguridad, los permisos históricos, el libro electrónico, la licencia de materiales y la reversión al despliegue anterior. Para un eventual piloto autorizado, exigir la conciliación de PAYMENT_ACCEPTANCE_REPORT.md. El cambio de proveedor o precio requiere renovar la prueba. No convertir el éxito de GitHub o de Vercel en autorización de cobro.

Se probaron 25 rutas en Playwright y 45 pares de ruta y ancho sin desbordamiento horizontal en el servidor local. Los anchos fueron 360, 390, 768, 1024 y 1440 px. Las nueve rutas fueron inicio, tienda, agenda, descarga de agenda, regalos, creación, astrología, herramientas y pedidos. No se verificaron todavía las compras o el caché de una nueva versión en el dominio real.

---

## Archivo histórico · no utilizar para autorizar la versión V2

# Production Acceptance Report — phase 2 (2026-11-30)

Status legend: ✅ verified · 🚧 implemented, blocked by external item · ❌ not done (reason)

| # | Acceptance item | Result | Evidence |
|---|---|---|---|
| 1 | Legacy APIs unreachable when closed | ✅ code + unit | `requireModuleEnabled` in interactions/chat/messages/random/rewind/discovery/recommendations; tests/showcase-phase2 |
| 2 | Unauthorized contact absent | ✅ code | `/api/profile/whatsapp` 410; profile page has no WhatsApp/chat; tests updated |
| 3 | Underage cannot publish | ✅ code | existing adult gate + review status; production registration unchanged |
| 4 | Unreviewed profiles stay private | 🚧 migration pending | `directory_status='approved'` filter; PGlite harness proves it; not yet in production DB |
| 5 | Violating content blocked | 🚧 migration pending | moderation pipeline + queue + admin RPCs validated in PGlite |
| 6 | Banned profiles cannot promote | 🚧 migration pending | boost RPCs require active account; pending DB apply |
| 7 | Hidden profiles unreachable via old routes | ✅ code | `/perfil/[handle]` visibility gates; favorites filtered; UUID canonical redirect |
| 8 | Private regions don't leak via search/stats | ✅ code | phase-2 RPC filters (`show_city`/`show_district`); harness shows pending/approved behavior |
| 9 | Real Google registration | ❌ external | Google provider not enabled; `google:false` |
| 10 | Real profile creation | ✅ existing | onboarding/profile flow already deployed |
| 11 | Photo/video upload review | 🚧 migration pending | photo pipeline deployed; profile videos need migration |
| 12 | City search returns real compliant profiles | 🚧 migration pending | RPC ready; production DB lacks the RPCs |
| 13 | Favorite/follow/share | ✅ code | favorites/follows deployed; share button pending ⬜ |
| 14 | Production DB migration executed | ❌ external | no Supabase access token/password in workspace or GitHub secrets |
| 15 | 168h paid entitlement | 🚧 credentials | code + PGlite test pass; no PayPal sandbox credentials |
| 16 | 72h referral reward | 🚧 migration pending | code + PGlite test pass |
| 17 | Boost sorting + 40% cap | 🚧 migration pending | `boost_weight_for_user` + quota RPCs ready |
| 18 | Real impression stats | 🚧 migration pending | observer + RPC ready |
| 19 | Payment webhook + refund | 🚧 credentials | webhook signature code ready; no sandbox run |
| 20 | Real mobile operation | ✅ partial | responsive pages shipped; device QA pending |
| 21 | Production matches accepted git version | ✅ | deployed `da27009aae72` = merged main; smoke passed |

## Current production

- `https://citafuego.com` → `da27009aae72` (production).
- Phase-2 code (this round) is on the feature branch pending merge/deploy; see IMPLEMENTATION_STATUS.md.

## Honest bottom line

Items 1–3, 7, 8 and 13 are already satisfied in code. Items 4–6, 11, 12, 15–18 are implemented and PGlite-validated but **do not exist in the production database yet** because the production migrations cannot be executed from this environment. Items 9, 14, 19 remain blocked on owner credentials (Google Cloud, Supabase admin, PayPal). None of the blocked items is described as done.

- Update: production serves f5e68846ffa9 after the phase-2 merge. Item 21 (production matches accepted git version) is now satisfied for the phase-2 application code; main differs only by smoke/doc updates (0dac5e7).
- Update: production serves 63d7ee5490bf. Database error semantics, viewer controls and legacy cleanup are live and smoke-verified. DB migration and real business loop remain blocked on Supabase owner authorization (SQL editor was opened with the ready-to-paste bundle).