# Privacy & Security Review — showcase iteration (2026-11-30)

## Privacy changes in this iteration

1. Public profile visibility is opt-in and three-level (`public` / `authenticated` / `hidden`). Default `authenticated` keeps the pre-existing privacy posture. Nothing became public by default.
2. `show_age` defaults false; `show_city`/`show_district` default true only because those fields were already public-facing in the dating profile — owners can now hide them.
3. `public_index_enabled` defaults false, so search engines do not index personal profiles unless the owner explicitly opts in. Profile pages must be excluded from sitemap until then.
4. Only approved photos of publicly-visible profiles receive short-lived (300 s) signed URLs through SECURITY DEFINER functions granted to `anon`/`authenticated`. Storage buckets stay private; no permanent public URLs are minted.
5. Guests see only the public showcase bundle (name, bio, consented city/district/age, interests, approved photos, counters). No contact, WhatsApp, identity or dating data leaks to anonymous visitors.
6. `/favoritos` is marked noindex/noarchive and requires login.
7. No precise GPS, no home addresses, no private emails/phones are exposed by the directory RPCs. `get_public_profiles_page` joins only public, moderated fields.
8. Favorite toggle and visibility PATCH verify `auth.uid()` server-side; visibility is owner-only via RLS (profiles row update).

## Security checks in this iteration

- SQL injection: all new RPCs are parameterized functions; filters use bind parameters and `ilike` with parameter values.
- XSS: React escaping; signed URLs inserted only as `src` values; no `dangerouslySetInnerHTML` with user content added.
- CSRF: mutating APIs (`/api/profiles/favorite`, `/api/profiles/visibility`) rely on Supabase session auth and are same-origin fetch calls.
- Broken access: public RPCs return only consented public fields; moderation/admin RPCs fail closed with `forbidden` for non-admins and are revoked from `anon`.
- Idempotency: favorite toggle is a PK-constrained upsert/delete; payment grants stay behind the existing idempotent order functions.
- Crawling: bot/scraper abuse on `/api/profiles/public` is bounded by page size caps (≤60) and no personal identifiers.

## Remaining risks (honest)

- Production DB has neither the commercial nor the showcase migration applied, so the new RPCs do not exist in production yet; the app falls back to empty grids (fail-safe, no fake data).
- The 300-second signed URL approach loads storage create_signed_url per row; under heavy traffic this should be replaced with a cached CDN transform — planned, not implemented.
- No external pen test has been run; the existing security review remains the baseline.

## Phase 2 additions

- New profiles: age/city/district public flags default OFF; visibility default authenticated; indexing default OFF.
- Hidden regions are excluded from filters, search matching and city statistics; favorites hide non-public profiles.
- External transactional contacts (WhatsApp/Telegram/private email) are closed product-wide; the WhatsApp API returns 410.
- Directory publication adds a review status with content-version re-review triggers; unreviewed profiles cannot be publicly fetched, signed or counted.