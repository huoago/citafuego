# SEO & GEO Report — showcase iteration (2026-11-30)

## Routes shipped this iteration

| Route | Purpose | Rendering |
|---|---|---|
| `/explorar` | public profile directory with search/sort/filters | SSR (force-dynamic) |
| `/perfiles-destacados` | promoted + verified pages | SSR |
| `/ciudades` | national city directory with real counts | SSR |
| `/lima` | Lima directory + district links + real grid | SSR |
| `/lima/[distrito]` | district guide + real grid (existing) | SSR/SSG params |
| `/arequipa`, `/cusco`, `/trujillo` | phase-2 city directories | SSR |
| `/{city}/[distrito]` | phase-2 district pages | SSR |
| `/crear-perfil` | 307 to `/registro` | redirect |
| `/ayuda` | help hub | static |
| `/perfil/[handle]` | profile page (noindex unless owner opted in) | SSR |

## Technical SEO already enforced

- `robots.txt` and `sitemap.xml` exist; private prefixes (`/perfil`, `/me`, `/admin`, `/chats`, …) are excluded and smoke-tested.
- Canonical, Open Graph, Twitter cards via `publicMetadata` for every public page.
- JSON-LD: Organization/WebSite/Product/BreadcrumbList on existing pages. ProfilePage/Person per-profile Schema is pending real public profiles (no fabricated entities).
- Internal linking: district ↔ city ↔ directory ↔ boost/invite pages.
- Lighthouse/SEO gate runs in CI (`seo-quality` workflow) and passes on the built app.
- Default profile pages are not indexable until `public_index_enabled`; when enabled later, they must be added to the sitemap and removed on opt-out.

## Spanish keyword targets implemented in copy (natural, not doorway)

- perfiles personales en Perú → `/explorar`, `/ciudades`, `/peru`
- fotos de perfiles en Lima / descubre personas en Lima → `/lima`, district pages
- perfiles verificados en Perú → `/perfiles-destacados`
- crear perfil personal gratis → `/crear-perfil`, home, city CTAs
- destacar mi perfil personal → `/boost`, `/perfiles-destacados`
- comunidad de personas en Perú → `/peru`, home explainer

Prohibited SEO targets (not used): escorts, masajes eróticos, sexting, tarifas, servicios sexuales.

## GEO state

- Search Console: **not verified** — no ranking, impressions or index data exists; nothing is fabricated.
- GA4: code and consent banner exist; measurement ID missing, so no analytics data.
- AI crawlers: compliant crawlers allowed per robots policy; no misleading AI-content pages.

## Known gaps

- Production still serves commit `c96d154` — this iteration's pages are on `main` and deploy automatically at the next quota window (scheduled recovery job).
- Indexing data, CWV field data and keyword positions are unavailable until GSC/GA4 are connected by the account owner.
