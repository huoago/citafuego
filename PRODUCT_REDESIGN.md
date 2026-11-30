# Product Redesign — CitaFuego showcase directory

## Positioning

**CitaFuego — Descubre personas, historias y estilos de vida.**

CitaFuego becomes a national (Peru-first) platform of personal profiles: photos, interests, lifestyle and verified pages. Registration, profile creation, browsing, favorites and follows are free. The only paid product is the platform's own 7-day profile promotion. Sexual-service advertising, transactional dating, escorting and user-to-user payments are prohibited.

## Home and directory

- Homepage keeps the existing illustrative preview (clearly labeled "Vista previa · ejemplo ilustrativo") and adds a real public profiles section fetched from the approved directory; it renders nothing when no approved public profiles exist (no fake data).
- `/explorar` is the real public directory with server-rendered cards, search, verified filter and sorting (Recomendado / Más recientes / Actualizados / Verificados).
- `/perfiles-destacados` shows promoted and verified pages from real entitlement data.
- Bottom navigation is now: Inicio `/`, Explorar `/explorar`, Favoritos `/favoritos`, Mi perfil `/perfil`. Legacy dating quick links remain in the authenticated top nav.

## City architecture

- `/ciudades` lists cities with real counts from approved public profiles; empty cities show a true empty state.
- `/lima`, `/callao`, `/arequipa`, `/cusco`, `/trujillo` render district lists + real grids; per-district pages exist for Lima and the phase-2 cities.
- Static city/district data lives in `src/lib/cities.ts`; no fabricated profiles are injected.

## Profile page

- Public route `/perfil/[handle]` resolves both `social_handles` and the legacy `u<hash>` fallback; UUID links 307 to the canonical handle URL.
- Visibility levels: public (everyone), authenticated (logged-in only), hidden (owner only). Default `authenticated` preserves current privacy.
- Opt-in public fields: `show_age`, `show_city`, `show_district`; search indexing per profile via `public_index_enabled` (default false).
- Guests see only the public showcase; logged-in members see the full social view. Favorites button and follow button only act when authenticated.

## Media

- Photos keep the existing review pipeline (pending/approved/rejected/hidden/removed), primary photo and ordering.
- `profile_videos` table with the same moderation states is added; video upload UI is the next incremental task.
- Only approved photos of public profiles get temporary signed URLs via server functions; no permanent public URLs are exposed.

## Modules demoted but kept

Swipe, AI Match, Matches, Chat and video calls stay intact under feature flags (`SWIPE_ENABLED`, `AI_MATCH_ENABLED`, `CHAT_ENABLED`, `VIDEO_CALLS_ENABLED`, default true) so existing users are not broken. They are no longer presented as the primary business.

## Payments

- BOOST_7D: PayPal US$1.99 (Orders v2, server-verified capture + webhook), 168 h, one-time.
- Yape S/6.99: readiness endpoint exists; channel stays closed until real merchant credentials are configured and verified.
- Google Pay / Apple Pay: closed until the selected processor supports the business category and merchant config is complete.
- No subscriptions, no new paid products.

## What changed in this iteration

- `supabase/migrations/20261201120000_showcase_directory_v1.sql` (additive, idempotent): visibility columns, `profile_favorites`, `profile_videos`, `moderation_queue`, public directory RPCs, admin moderation RPCs, feature flags.
- New routes: `/explorar` (rewritten), `/perfiles-destacados`, `/ciudades`, `/favoritos`, `/arequipa`, `/cusco`, `/trujillo`, `/{city}/[distrito]`, `/crear-perfil`, `/ayuda`.
- Profile route moved from `(app)/perfil/[userId]` to public `perfil/[handle]` (guest + authenticated rendering).
- Bottom nav switched to the four public destinations; unread-chat badge moved to the authenticated top nav.
- New APIs: `GET /api/profiles/public`, `POST /api/profiles/favorite`, `PATCH /api/profiles/visibility`, `GET /api/payments/yape/readiness`.
- New components: `ProfileCard`, `DirectoryGrid`, `DirectoryFilters`, `FavoriteButton`, `VisibilitySettings`, `PublicDirectoryPreview`, `CityDirectoryPage`, `CityDistrictPage`.
