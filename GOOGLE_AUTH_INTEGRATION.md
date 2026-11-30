# Google Authentication Integration

**Status:** code complete; external provider setup blocked on owner Google/Supabase access.
**Production readiness on 2026-11-30:** `{"google":false}` from `https://citafuego.com/api/auth/readiness`.

## 1. What is implemented

- Real OAuth redirect through Supabase Auth: `src/app/auth/google/route.ts` calls `signInWithOAuth({ provider: 'google' })`.
- No Google Drive, Gmail, Contacts, Calendar or other scopes are requested. The provider uses the standard `openid email profile` sign-in.
- Safe `next` handling: only local paths starting with `/` and not `//` are accepted.
- Supabase handles the OAuth state and PKCE code exchange; the callback is `/auth/confirm`.
- After the callback, the existing adult/legal gate still applies:
  - no `user_private` row → `/registro/completar` for birth date and legal consent;
  - no active profile → `/onboarding`;
  - suspended/banned accounts cannot browse.
- Google is not treated as age verification, identity verification or photo approval.
- A Google avatar is never automatically used as an approved dating photo.
- Referral attribution is preserved by the `cf_ref` HttpOnly cookie. It is set by `/invite/CODE` or `/registro?ref=CODE` and claimed only after activation.
- The Google entry appears only when `/api/auth/readiness` reports `google:true` (see `GoogleContinueLink`), so a dead OAuth button is not shown on public pages.
- Entry points are registered for:
  - `/` homepage;
  - `/iniciar-sesion` and `/registro` through the existing auth method switcher;
  - `/invite`;
  - `/lima` and `/lima/[distrito]`;
  - `/boost`.

## 2. Required external setup (owner action)

### Google Cloud

1. Open <https://console.cloud.google.com/> with the Google account that owns CitaFuego.
2. Create or select a project named **CitaFuego Production**.
3. Configure the OAuth consent screen:
   - App name: `CitaFuego`
   - User support email: owner-controlled support address
   - App homepage: `https://citafuego.com`
   - Privacy policy: `https://citafuego.com/privacidad`
   - Terms: `https://citafuego.com/terminos`
   - Authorized domain: `citafuego.com`
   - Scopes: `openid`, `email`, `profile` only.
4. Create an OAuth **Web application** client.
5. Add the exact Supabase callback URL shown by Supabase Auth → Providers → Google. It normally looks like:
   `https://stfbybkutnoqoxhqxyou.supabase.co/auth/v1/callback`
6. Add authorized JavaScript origins only if a separate Google Identity Services/One Tap client is later added:
   - `https://citafuego.com`
   - `https://www.citafuego.com`
7. Publish the consent screen to production when ready. Test users are not a production launch state.
8. Copy the Client ID and Client Secret directly into Supabase Auth → Providers → Google. Do not paste them into GitHub or this repository.

### Supabase

1. Authentication → Providers → Google: enable, paste Client ID/Secret, save.
2. Authentication → URL Configuration:
   - Site URL: `https://citafuego.com`
   - Redirect URLs: `https://citafuego.com/auth/confirm`, `https://www.citafuego.com/auth/confirm` (the proxy normalizes www to apex).
3. Set the public feature flag `GOOGLE_LOGIN_ENABLED=true` through the existing admin/feature-flag control after the provider is verified.
4. Review identity linking policy. For accounts with the same email, prefer a deliberate verification step over silent automatic linking. Supabase manual linking and email confirmation settings must be chosen by the owner.
5. Keep the Google provider disabled until the consent screen, callback and test login are verified.

## 3. Verification checklist

- [ ] Google Cloud consent screen shows the correct app name, domain, privacy and terms URLs.
- [ ] Supabase provider enabled with the production client.
- [ ] `GET /api/auth/readiness` returns `google:true`.
- [ ] Homepage shows “Continuar con Google”.
- [ ] New Google user is sent to `/registro/completar` and cannot skip the 18+ gate.
- [ ] Existing Google user with active profile reaches `/descubrir`.
- [ ] Suspended Google user is blocked.
- [ ] Invite link → Google signup → activation records a pending referral.
- [ ] No Google Drive/Gmail/Contacts scopes appear on the consent screen.
- [ ] No Google access token is stored in the CitaFuego database.
- [ ] Logout clears the Supabase session and the next login requires Google again.

## 4. Security notes

- The OAuth client secret stays in Supabase, never in the Next.js bundle.
- The callback verifies the session through Supabase before any redirect.
- CSRF/state is handled by the Supabase OAuth flow; PKCE is used by the Supabase SSR client.
- A nonce is not exposed by the Supabase hosted OAuth flow. If the owner requires a custom ID-token flow with an explicit nonce, that is a separate architecture change and must not be mixed with the current Supabase session.
- Login rate limiting and account-takeover controls remain the existing Supabase/Edge controls. Google login does not bypass them.
- The Google button is hidden unless readiness is true; it is not a fake or disabled OAuth page.

## 5. Current blocker

No Google Cloud or Supabase owner session is available in this workspace. The production readiness endpoint still reports Google as unavailable. The code is ready, but enabling it requires the owner to complete the steps above.
