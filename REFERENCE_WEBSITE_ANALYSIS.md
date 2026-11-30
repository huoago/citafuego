# Reference Website Analysis — photokinesiologas.com

**Date:** 2026-11-30 · **Method:** public structure observation only (homepage, sitemap index, structural web sitemap). No user photos, phone numbers, private data, ad texts or pricing were copied. The `sitemap_anuncios_*` files were not opened.

## What was actually observed

1. **Site title:** "Kines en Perú | Photokines". Homepage renders heavily client-side; the server HTML alone was truncated, so the visual card layout could not be fully confirmed from static fetch.
2. **Navigation (from 404 shell):** Precios, Publicar anuncio, Panel de control, Contactar, Textos legales. It is a directory + paid classified model with a publisher dashboard.
3. **Sitemap segmentation:** `sitemap_web_*` (structural/city pages) and `sitemap_anuncios_*` (ad listings) are separate. Only the structural web sitemap was inspected.
4. **City directory:** `/kines/ciudades` and per-city pages `/kines/{city}` (Abancay, Arequipa, Ayacucho, Cajamarca, Chiclayo, Cusco, Huancayo, Ica, Iquitos, Lima Metropolitana, Piura, Puno, Tacna, Trujillo, Tumbes, etc.).
5. **District nesting:** `/kines/lima-metropolitana/{district}` with districts matching Lima/Callao (Miraflores, San Isidro, Barranco, Surco, San Borja, Lince, Jesús María, La Molina, Magdalena del Mar, Los Olivos, Comas, SJL, SJM, VES, VMT, Callao districts, etc.).
6. **Guessed legacy route `/kines-en-lima` returns 410** (moved/removed), consistent with a restructured slug scheme.
7. **Categories present in the public sitemap that CitaFuego must NOT replicate:** `masajes-eroticos-mujeres`, `masajes-eroticos-hombres`, `masajes-eroticos-travestis`, `videollamadas-sexting-*`. These confirm the reference site monetizes sexual-service advertising. CitaFuego explicitly prohibits this model, these categories, their pages and their SEO strategy.

## What was NOT inspected (on purpose)

- Individual ad pages (`sitemap_anuncios_*`): these contain user photos, personal data and service ads; copying or crawling them is prohibited by the task.
- Pricing tables, published profiles, contact data, images, brand assets.

## Reference-to-CitaFuego comparison table

| Area | Photokines (observed) | CitaFuego decision |
|---|---|---|
| Home = photo card directory | Present (ad grid model) | 可参考 — implemented as `/explorar` grid + home public preview |
| City directory `/ciudades` | `/kines/ciudades` | 可参考 — implemented `/ciudades` |
| Per-city pages | `/kines/{city}` | 已实现 — `/lima`, `/arequipa`, `/cusco`, `/trujillo`, `/callao`, `/peru` |
| Per-district pages | `/kines/lima-metropolitana/{district}` | 已实现 — `/lima/[distrito]`, phase-2 city districts |
| Search and filters | Assumed (ad directory) | 已实现 — `/explorar?q=&orden=&verificado=` |
| Profile/detail page | Publisher ads | 已实现 — `/perfil/[handle]` public page with privacy gates |
| Photos and videos | Ad galleries | 需要优化 — photos done; profile videos schema added, upload UI pending |
| Verification badge | Present in ad model | 已实现 — only real review-based badges |
| Favorites | Assumed | 已实现 — `/favoritos` + `profile_favorites` |
| Publisher dashboard | Panel de control | 已实现 — `/perfil` + `/me/boost` + admin |
| Paid promotion | Precios + paid ads | 已实现 — BOOST_7D US$1.99 / Yape S/6.99 (gated) |
| Mobile layout | Unknown from static fetch | 需要优化 — responsive grid done; needs device QA after deploy |
| Page speed | Unknown from static fetch | 需要优化 — Lighthouse gate in CI; production Core Web Vitals not measured |
| Erotic-massage / sexting categories | Present in sitemap | 禁止实现 — no such categories, routes, copy or SEO targets |
| Pay-per-ad / service prices on profiles | Core of their model | 禁止实现 — profiles never show prices, hours, availability or transactional contact |
| Contact channels (phone/WhatsApp) | Core of their ads | 禁止实现 by default — contact stays private unless voluntarily published and moderated |

## Conclusion

Photokinesiologas is a useful structural reference for: photo-grid directory, city/district URL architecture, publisher dashboard and paid promotion placement. Its commercial core (erotic service ads, sexting calls, per-ad pricing, open contact data) is explicitly excluded from CitaFuego. Nothing was copied from the reference site; the comparison is based on public URL structure and navigation labels only.
