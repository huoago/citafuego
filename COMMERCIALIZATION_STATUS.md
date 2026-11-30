# Commercialization Status — Combined Phase 1 + Phase 2

**Date:** 2026-11-30
**Code commit:** `15b4e99fb49e100cf0f3a4e5328c1a551b81b0a` (before documentation and Google/SEO additions)
**Production:** `https://citafuego.com`

| Area | Developed | Tested locally | Deployed | Really verified in production | Blocker |
|---|---|---|---|---|---|
| BOOST_7D product and 168h entitlement | Yes | Yes (PGlite + contract) | Pending final merge | No | DB migration not applied |
| Unified queue / paid-first pause | Yes | Yes | Pending | No | DB migration |
| 3-day referral + 24h review + monthly cap | Yes | Yes | Pending | No | DB migration |
| Verified impressions | Yes | Yes | Pending | No | DB migration |
| Exposure dashboard | Yes | Build | Pending | No | DB migration |
| Purchase protection threshold | Yes | Yes | Pending | No | DB migration |
| PayPal Orders v2 / webhook | Yes | Contract only | Pending | No | Credentials absent |
| PayPal hosted NCP link | Observed 1.99 one-time | Manual inspection | Not embedded for auto credit | No | Cannot bind user/order or verify webhook |
| Google Pay | No (intentionally closed) | N/A | No | No | Merchant eligibility absent |
| Google login | Yes | Contract | Pending | No | Supabase/Google provider not enabled |
| Google button placement | Yes | Build | Pending | No | Hidden until readiness `google:true` |
| GSC verification | No | N/A | No | No | Owner Google/DNS |
| Sitemap/robots/canonical | Yes | Local smoke + tests | Pending | No | Deploy |
| Country/Callao pages | Yes | Build | Pending | No | Deploy |
| GA4 consent instrumentation | Yes | Contract | Pending | No | Measurement ID absent |
| GSC/GA4 admin data | Status page only | Build | Pending | No | API credentials absent |
| Legal pages | Yes | Build | Pending | No | Operator legal data absent |
| Admin commercial dashboard | Yes | Build/contract | Pending | No | DB migration |
| Cron/scheduler | Yes (OIDC) | Contract | Pending | No | Service role/DB migration |
| Competitor analysis | Yes (public pages) | N/A | Docs | N/A | Private features not verified |
| 30-point E2E | No | No | No | No | DB, PayPal, Google, test accounts |

## Honest conclusion

The code for the commercial system is substantially implemented and locally validated. The production database migration, payment credentials, Google provider, Search Console, GA4 and legal operator data are **not** available in this workspace. The static PayPal page is confirmed to be US$1.99 and one-time, but it cannot safely grant automatic entitlement without server-side order binding/webhook verification.

Until those items are completed, the correct production state is:
- public marketing/product pages deployable;
- buy button disabled when PayPal is not configured;
- no automatic entitlement without DB;
- Google button hidden when provider is unavailable;
- no Google Pay button;
- no claimed search rankings, analytics or revenue.

## 2026-11-30 22:03Z deploy

- Production now serves da27009aae72 (environment production). /citas fixed (login redirect). Full production smoke passed against the live site.