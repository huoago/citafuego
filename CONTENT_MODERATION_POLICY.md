# Content Moderation Policy — CitaFuego showcase platform

## Scope

Moderation applies to nicknames, bios, interests, photos, videos, links, QR codes and promotion requests. Sexual-service advertising, paid companionship and transactional-dating content are prohibited in any disguised form.

## What is prohibited

1. Sexual-service ads, prices, hours, "disponibilidad", service menus or booking signals.
2. Paid companionship, escorting, sugaring, and any user-to-user payment for encounters.
3. Nudity/pornography and minors in any context.
4. Trafficking, coercion, harassment, extortion and threats.
5. Impersonation and unauthorized third-party photos.
6. Contact data as ad: phone/WhatsApp/Telegram QR codes posted as transactional ads.
7. Links to external ad/booking sites.

## Detection layers

1. **Keyword rules** (Spanish variants, slang, leet forms) — first pass, never auto-bans.
2. **OCR** on uploaded images for prices, phones and QR codes (existing moderation pipeline).
3. **Existing content-safety model** (Vercel AI Gateway / gemini flash as configured) for images and text.
4. **Human review queue** — `moderation_queue` table with `pending/approved/rejected/escalated`; admin RPCs `admin_list_moderation_queue`, `admin_review_moderation_item` (admin-guarded, audited).
5. **User reports + appeals** — existing reports and appeal flows remain authoritative for disputes.

## Rules

- High-risk content never becomes public, not even when promoted. Payment cannot bypass moderation.
- Rejected publishers can appeal; review decisions are logged with reviewer identity.
- Confirmed severe cases (trafficking, minors) are escalated for reporting to the competent authorities.
- Deleting a price or hiding a phone number does not "clean" an ad: the account is treated as transactional and loses promotion/public visibility.
- The promotion request itself is moderated; Destacado badge only reflects an active, compliant entitlement.

## Current implementation state

- `moderation_queue` + admin RPCs: in migration `20261201120000_showcase_directory_v1.sql` (validated in PGlite harness). Not yet applied to production DB.
- Admin screen: `/admin/moderation` (list view). Review actions through admin RPC.
- Existing photo/text pipelines unchanged and still enforced.
