# Google Analytics 4 Report

**Status:** integration code implemented; **not connected** because no GA4 measurement ID or Data API credentials exist in this workspace.
**No analytics traffic, conversion or revenue data is claimed.**

## 1. What was implemented

- `src/lib/analytics/client.ts`: consent-gated `trackEvent`, with no PII and no sensitive dating data.
- `src/components/analytics/google-analytics.tsx`:
  - loads `gtag.js` only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set;
  - requires explicit consent (`cf_analytics_consent=granted`);
  - uses `anonymize_ip`, disables Google Signals and ad personalization;
  - offers an explicit reject option;
  - links to the cookie policy.
- Events wired:
  - `sign_up` and `login` on successful account auth;
  - `begin_checkout` on the PayPal boost purchase;
  - `purchase` and `boost_activated` on the verified return page;
  - `payment_failed` when checkout creation fails;
  - `referral_link_click` for copy, native share, WhatsApp, Facebook and Telegram.
- Events deliberately not sent:
  - name, email, phone;
  - chat/message bodies;
  - exact location;
  - sexual orientation, sexual history, private preferences;
  - payment card data.

## 2. Why it is not active

- `NEXT_PUBLIC_GA_MEASUREMENT_ID` is empty.
- No GA4 property/Data API service account is connected.
- No consent banner can be considered production-verified until a measurement ID exists and a real browser test is performed.

## 3. Required setup

1. Create/reuse a GA4 property **CitaFuego GA4**.
2. Add a Web data stream for `https://citafuego.com`.
3. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-...` in production.
4. Link GA4 to Google Search Console.
5. Create a service account with read access to the GA4 property and store:
   - `GOOGLE_ANALYTICS_CLIENT_EMAIL`
   - `GOOGLE_ANALYTICS_PRIVATE_KEY`
   - `GA4_PROPERTY_ID`
6. Verify consent: reject → no `gtag` request; accept → one `gtag` load, events visible in Realtime/DebugView.
7. Verify purchase event uses the real internal order UUID as `transaction_id` and is not duplicated.

## 4. Event contract

| Event | Trigger | Safe parameters |
|---|---|---|
| `sign_up` | Account registration success | `method=account` |
| `login` | Account login success | `method=account` |
| `begin_checkout` | PayPal order created and redirecting | `method`, `value`, `currency`, `items` |
| `purchase` | Verified payment return | `transaction_id`, `value`, `currency`, `items`, `item_name` |
| `boost_activated` | Verified entitlement return | `product` |
| `payment_failed` | Create-order failure | `stage`, coarse `reason` |
| `referral_link_click` | Share/copy action | `channel` |

## 5. Remaining work

- Google login success event (requires a safe client hook on the OAuth callback).
- `refund` event (server-side Measurement Protocol or admin event, needs API secret and consent mapping; not implemented).
- Funnel dashboard in admin (requires Data API credentials).
- Real consent review for Peru data-protection requirements.
- No data is fabricated when GA4 is disconnected.
