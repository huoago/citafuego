# Product Compliance Audit — showcase positioning

Audited against the current source on 2026-11-30 (post phase-2 fixes).

## 1. Adults only

- Registration enforces an adult birth date (`isAdultBirthDate`) with Turnstile and legal-document consent.
- Public pages state “Solo adultos 18+”. Underage registration fails closed.
- Legacy social-auth completion path keeps the same adult gate.

## 2. No sexual-services business

- No routes, categories, filter values or SEO targets for escort/massage/sexting content.
- Profile model has no price, tariff, availability, booking or transactional-contact fields.
- Moderation policy explicitly rejects disguised service ads (removing a price does not clean an ad).

## 3. Content review closed loop

- `directory_status` (pending/approved/rejected/hidden) gates the directory RPCs, detail RPC, photo signing, city counts and boost eligibility.
- Content edits (bio/city/district/occupation/languages, photo changes, interests, videos) reset the profile to `pending` via triggers.
- Admin review: `/admin/directory` queue + `admin_set_directory_status` RPC (admin-guarded, audited). Moderation queue and appeals remain.
- High-risk content never becomes public, promoted or indexed.

## 4. Privacy

- New profiles default to hidden age/city/district; visibility defaults to `authenticated`; indexing defaults off.
- Hidden regions are excluded from filters, search matching and city statistics.
- Favorites only return profiles that are still publicly approved; hidden/blocked profiles disappear from the list.
- Signed photo URLs are 300-second, review-gated and storage buckets stay private.
- UUID profile URLs 307 to the canonical handle; hidden profiles return notFound for anonymous viewers.

## 5. Legacy modules

- Swipe/AI Match/Chat/video-calls are OFF by default with server-side enforcement (503 on APIs, redirects on pages). Nothing was deleted: history and code remain.

## 6. Payments

- Only BOOST_7D (US$1.99 PayPal / S/6.99 Yape when configured) and REFERRAL_BOOST_3D exist. No subscriptions, no user-to-user money, no new products.
- Grants happen only after server-verified capture/webhook; refunds revoke entitlements.

## Residual compliance gaps (user-owned)

- Operator name, RUC, address, responsible person and Libro de Reclamaciones channel are still missing → real charging stays blocked.
- Google OAuth, Search Console and GA4 are not connected yet.
- Phase-2 DB migration must be applied for the review-gated directory to take effect in production.
