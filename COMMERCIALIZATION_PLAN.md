# CitaFuego — Commercialization Plan

## 1. Product

**Impulso de perfil – 7 días (BOOST_7D)**
- US$1.99, USD, one-time.
- 168 hours.
- Priority weight 2.5 within eligible candidates.
- No auto-renewal.
- Visible price, duration and limitations before checkout.
- No guaranteed likes, matches or impressions.

**Invita y gana (REFERRAL_BOOST_3D)**
- 72 hours for the inviter after a qualifying referral.
- 24-hour observation + antifraud review.
- Maximum 5 rewards per Lima calendar month.
- 30-day activation window.
- Paid boost runs first; free time is preserved in the queue.

## 2. Entitlement rules

- Normal weight: 1.0.
- Referral weight: 1.5.
- Paid weight: 2.5.
- One active weight per user.
- Paid purchases queue in order; a paid boost preempts an active referral and pauses its remaining time.
- Expiry is evaluated live by the recommendation query, not only by cron.
- Ban/restriction removes recommendation eligibility even if paid.
- Refund/chargeback revokes the associated entitlement.
- Client clock changes cannot extend the server-side entitlement.

## 3. Recommendation rules

Hard filters remain:
- adult status;
- reciprocal age/preferences;
- intention;
- city/area/distance;
- privacy/visibility;
- account status;
- approved photo/review state for boosted users;
- block/sanction;
- already matched or explicitly passed.

Ranking:
`base compatibility × boost weight × fairness − repeat-exposure penalty + new-user/coverage adjustment`.

Per-page boosted cap: 40 % (configurable). If there are not enough normal candidates, the cap may be filled with boosted candidates so the page is not empty; this is logged as a configured exception, not a promise.

## 4. Purchase protection

- The purchase button is blocked when fewer than 30 active, reciprocally eligible candidates with approved photos exist in the last 7 days.
- Threshold is configurable by an authorized operator.
- Users with low density see the free invitation path instead.
- A paid user with no valid impressions is flagged for fulfillment review; this is not automatically treated as fraud.

## 5. Payment

Primary: PayPal Orders v2 with server-side create/capture, amount/currency/merchant verification and signed webhooks.
Google Pay: closed until merchant eligibility and a supported provider configuration are verified. A static payment page is not treated as automatic entitlement.

## 6. Acquisition

- Google login (once owner enables provider).
- Country/city/district SEO with substantive Spanish content.
- Invite loops with 72-hour reward and monthly cap.
- No fake users, bots, purchased traffic, fake reviews or fake urgency.

## 7. Economics

Do not treat GMV as profit. Record:
- gross captured;
- PayPal/processor fees when a real fee source exists;
- refunds and chargebacks;
- net recorded receipts;
- infrastructure, moderation, content and promotion costs entered by the owner;
- taxes and legal costs only when supplied.

The admin currently reports net recorded receipts without pretending to know PayPal fees. Fee data is `null/unknown` until a real transaction-fee import exists.

## 8. Launch gates

1. Database migration applied and verified.
2. PayPal sandbox end-to-end completed.
3. Real PayPal merchant approval and owner authorization for live money.
4. Two-account production E2E complete.
5. Legal operator identity, RUC/address, complaint book and refund channel supplied.
6. Google login provider enabled and tested.
7. Google Search Console verification and sitemap submitted.
8. No unresolved P0 security issue.

## 9. P2 / not authorized

- Auto-renewing subscriptions.
- Additional paid tiers or prices.
- Purchased traffic.
- New paid APIs or server upgrades.
- Google Pay production without merchant approval.
