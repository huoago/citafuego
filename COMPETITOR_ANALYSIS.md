# CitaFuego — Competitor Analysis

**Research date:** 2026-11-30
**Method:** public, logged-out pages fetched directly; no private pages, private APIs, user photos or copied profile content were used.
**Sources observed:**
- https://badoo.com/es-pe/contactos/peru/
- https://badoo.com/es-pe/contactos/peru/lima-region/lima/
- https://tinder.com/es/places/peru/lima

## 1. Observed public facts

### Badoo (Peru and Lima public pages)

Observed without logging in:

- Localized Spanish (`es-pe`) country and city landing pages.
- Page titles target “contactos” in Peru/Lima and “conocer gente”.
- Signup form asks for name, birth date, city, gender, email or mobile and password (minimum 8 characters).
- Google is one of several social providers offered; others observed were Facebook, MSN, VKontakte, Odnoklassniki, Yandex and Mail.Ru.
- Public profile teasers are shown with images hidden/blurred and the profile link goes to signup. Public pages do not expose private profile details.
- Public city pages use local context (Miraflores, San Isidro, Museo Larco, Circuito Mágico del Agua, etc.) and a signup CTA.
- The page claims “more than 100,000 people join Badoo every day”. This is Badoo’s own claim, not a CitaFuego metric and not verified independently here.

### Tinder (Lima public page)

Observed without logging in:

- Localized Spanish city page with a destination/breadcrumb structure (`/es/places/peru/lima`).
- Local date ideas (Museo Larco, Miraflores, Huaca Pucllana, Plaza Mayor, Pachacamac) and links to other Peruvian cities.
- Mentions Passport™ as a paid subscription feature, with a current-location prompt.
- Safety-tips and community-rules links are present.
- The page claims “55 billion matches to date”. This is Tinder’s own claim, not a CitaFuego metric.

## 2. Feature matrix

Legend: **Observed** = visible on public pages; **Not verified** = requires login/merchant/private access; **CitaFuego** = current repository or production state.

| Area | Badoo | Tinder | CitaFuego current | Gap / priority |
|---|---|---|---|---|
| Country/city SEO landing pages | Observed Peru + Lima | Observed Lima + other cities | `/peru`, `/callao`, `/lima`, district pages | Keep building unique pages; no thin city spam |
| Localized Spanish | Observed es-PE | Observed es | es-PE default | Keep |
| Google sign-in | Observed public Google option | Not verified from public page | Code exists; production readiness `google:false` | P0: enable provider + consent screen (owner action) |
| Email/phone signup | Observed | Not verified | Email gated; account username/password is primary | Keep multiple methods without clutter |
| Public profile privacy | Images hidden until signup | Not verified | Real profiles require auth; public examples labelled | Keep |
| Nearby / distance | Claimed in category | Passport for location change | Approximate distance buckets; no exact coordinates | Keep privacy-first |
| Interests / intent | Not verified without login | Observed profile guidance | Intent, interests, prompts | Add more optional fields only if useful |
| Photo verification | Not verified | Public safety pages mention verification | Selfie/photo review exists; optional | Keep trust signals distinct |
| Like / match / chat | Not verified without login | Not verified without login | Implemented | Keep and measure |
| Paid boost | Not verified | Paid subscriptions/boosts referenced publicly | 7-day BOOST_7D implemented in code; DB migration pending | P0: apply migration and test |
| Invite reward | Not verified | Referral mechanics not verified | 3-day referral queue implemented in code; DB migration pending | P0: apply and test |
| Payment methods | Not verified | Not verified | PayPal Orders v2 code; Google Pay closed | P0: PayPal credentials, then Google Pay eligibility |
| Safety tools | Public safety links | Public safety links | Report, block, sanctions, appeals | Keep and measure response times |
| PWA / mobile | Public mobile pages | Public mobile pages | PWA + bottom nav | Test on real devices |
| Structured data | Not audited | City pages have metadata | Organization, WebSite, Product, BreadcrumbList on selected pages | Add Article/FAQ only where content exists |
| Page speed | Not measured here | Not measured here | Build succeeds; field data not yet measured | Measure after deploy |

## 3. What not to copy

- No Badoo/Tinder logos, trademarks, user photos, profile text, private APIs or HTML/CSS assets were copied.
- Their public claims about daily joins/matches are not reused as CitaFuego claims.
- No fake online counts, fake testimonials or fake “people near you” were introduced.

## 4. CitaFuego differentiation to execute

1. **Peru-first, Lima-deep:** country and Callao pages plus real district pages, not a generic global directory.
2. **Transparent low-price boost:** US$1.99 one-time, 168 hours, no auto-renewal, real verified impressions.
3. **Free invite reward:** 3 days after a reviewed valid registration, capped monthly.
4. **Privacy by default:** approximate distance, no exact coordinates in discovery.
5. **Safety-first onboarding:** adult gate, consent, photo review, block/report, appeals.
6. **No engagement fabrication:** no bots, fake likes, fake matches or purchased traffic.

## 5. Immediate competitor-informed actions

- Keep the homepage focused on one primary action: create a profile or continue with Google.
- Keep Google sign-in next to the primary CTA on public pages once the provider is enabled.
- Make the city/country pages substantive and locally specific; avoid mass-generated duplicates.
- Explain the paid product in plain Spanish and avoid urgency tricks.
- Add public safety content and links from every city page.
- Measure registration conversion by source after GA4 is connected; do not guess.

## 6. Not verified / blocked

- Logged-in Badoo/Tinder features (likes, chat, verification, payment screens, refunds).
- Badoo/Tinder prices, fees, merchant terms and Google Pay availability.
- Any private analytics, traffic or revenue of competitors.
- Google Pay merchant eligibility for CitaFuego.
