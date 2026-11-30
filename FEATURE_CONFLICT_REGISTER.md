# Feature Conflict Register — legacy dating vs showcase product

Goal: one product (personal profiles showcase). Legacy dating code stays in the repository and in the database, but is OFF by default and cannot be reached through public UI, app navigation, profile pages or direct API calls.

| Surface | Conflict found | Resolution |
|---|---|---|
| Feature flags | Legacy modules enabled by default | Phase-2 migration sets SWIPE/AI_MATCH/CHAT/VIDEO_CALLS=false, SHOWCASE_DIRECTORY=true; server reads them deny-by-default |
| Server enforcement | Flags were UI-only | `src/lib/features/modules.ts` gates API routes with `requireModuleEnabled` → 503 `module_disabled` |
| Interactions API | Like/Pass reachable directly | `/api/interactions` gated on SWIPE_ENABLED |
| Discovery APIs | Feed/rewind/random reachable directly | `/api/discovery`, `/api/rewind`, `/api/random/*` gated on SWIPE_ENABLED |
| Recommendation APIs | Feedback reachable directly | `/api/recommendations/feedback` gated on AI_MATCH_ENABLED |
| Chat APIs | Messages/read-state/signals reachable directly | `/api/messages`, `/api/chat-read`, `/api/chat/*`, `/api/dates/*` gated on CHAT_ENABLED |
| App pages | Old pages still rendered | `(app)/descubrir, azar, likes, matches, chats, para-ti` redirect to `/explorar` when their module is off |
| Public marketing pages | Old dating copy/indexing | `/swipe, /chat-privado, /random-connect, /match-intelligence, /para-ti-info, /album-privado` now redirect; removed from sitemap |
| Top navigation | Dating quick links | `AppTopNav` renders only enabled modules (Explorar/Comunidad/Citas remain); bottom nav is Inicio/Explorar/Favoritos/Mi perfil |
| Homepage | Dating H1 and preview labels | H1 → “Descubre personas, historias y estilos de vida”; preview cards relabeled lifestyle; link cloud points to directory/cities |
| External contact | WhatsApp/Telegram/email/transactional links | `/api/profile/whatsapp` returns 410; settings page redirects; profile page no longer shows WhatsApp/Chat buttons; safety copy replaced |
| Profile page | “Abrir Chat CitaFuego” / contact block | Replaced with follow/favorite/report and “canales de contacto externos no se publican” |
| Structured data / SEO | Dating-titled pages indexable | Removed `/como-funciona`, `/match-intelligence`, `/para-ti-info` from PUBLIC_INDEXABLE_ROUTES and sitemap |

## Verification

- Unit/contract: `tests/showcase-phase2.test.ts` + updated profile/navigation tests (380 passing).
- Server enforcement covered by API-gate assertions in the same suite.
- Browser/SEO quality gates run in CI on every PR.
- Production acceptance requires the phase-2 DB migration (see BLOCKERS.md).
