# Feature Comparison — reference model vs CitaFuego showcase

Legend: ✅ implemented in code · 🚧 implemented but external-blocked · ⬜ not implemented yet · 🚫 prohibited by positioning.

| Feature | Photokines-like model | CitaFuego status |
|---|---|---|
| Public photo-card home | yes | ✅ `/` preview grid + `/explorar` real directory |
| Grid/list layout switch | present | ✅ grid on directory; list toggle pending ⬜ |
| Search by name/district/bio | assumed | ✅ `/explorar` query |
| City directory | `/kines/ciudades` | ✅ `/ciudades` |
| City pages | per city | ✅ Lima, Callao, Arequipa, Cusco, Trujillo (+ static list for others) |
| District pages | nested | ✅ `/lima/[distrito]`, `/{city}/[distrito]` for phase-2 cities |
| Profile page | ads | ✅ `/perfil/[handle]` (public/authenticated/hidden) |
| Age shown only by consent | unknown | ✅ `show_age` default false |
| City/district shown by consent | unknown | ✅ `show_city`/`show_district` default true |
| Photos album + primary + order | yes | ✅ existing photo manager |
| Life videos | yes (ads) | 🚧 schema + moderation states added; upload UI pending |
| Verification badge | present | ✅ real review only, never sold |
| Promotion badge | present | ✅ Promocionado/Destacado only while entitlement active |
| Favorites | assumed | ✅ `/favoritos` + RPC |
| Follows | assumed | ✅ existing social_follows |
| Share/report profile | assumed | ✅ report exists; share button pending ⬜ |
| Publisher dashboard | Panel de control | ✅ `/perfil`, `/me/boost`, `/admin/*` |
| Paid boost US$1.99 / S/6.99 | paid ads | 🚧 PayPal Orders API coded (no credentials); Yape closed until merchant verified |
| Referral reward | unknown | 🚧 coded; needs DB migration |
| Impressions/visits stats | unknown | 🚧 coded; needs DB migration |
| Content moderation queue | unknown | 🚧 table + admin RPC added; needs DB migration |
| SEO index opt-in per profile | unknown | ✅ `public_index_enabled` + default noindex for profiles |
| Schema.org ProfilePage/Person | unknown | ⬜ pending (requires live public profiles) |
| Google Pay / Apple Pay | unknown | 🚫 closed until processor eligibility verified |
| Service prices / hours / availability on profile | core of their model | 🚫 prohibited — no such fields |
| Erotic service categories | present | 🚫 prohibited — no routes, no copy, no SEO |
| Contact data on profile | core of their ads | 🚫 hidden by default; WhatsApp only if owner opts in (existing moderation) |

## Deliberate exclusions

- No per-ad pricing, no booking, no pay-per-view, no user-to-user money.
- No erotic/sexting categories or SEO landing pages.
- No scraping of reference profiles, photos, contacts or brand assets.
- Legacy dating modules (Swipe, AI Match, Matches, Chat, video calls) remain available but are no longer the primary product and stay behind their existing feature flags.
