# PayPal Integration — BOOST_7D

**Product:** Impulso de perfil – 7 días
**SKU:** BOOST_7D
**Price:** US$1.99 USD, one-time
**Duration:** 168 hours
**Auto-renewal:** prohibited and not implemented

## 1. Implementation

Server-only files:

- `src/lib/paypal/config.ts` — environment, credentials, fail-closed live mode.
- `src/lib/paypal/client.ts` — OAuth token, create order, capture, lookup, webhook signature verification.
- `src/lib/commercial/payments.ts` — order ownership, capture validation, service-role RPC.
- `src/app/api/payments/paypal/create-order/route.ts`
- `src/app/api/payments/paypal/capture-order/route.ts`
- `src/app/api/payments/paypal/return/route.ts`
- `src/app/api/payments/paypal/webhook/route.ts`
- `src/app/api/payments/orders/[id]/route.ts`
- `src/app/api/payments/paypal/readiness/route.ts`

Database mutation is service-role-only through `finalize_boost_order` / `refund_boost_order`.

## 2. Flow

1. Logged-in user clicks **Activar impulso por US$1.99**.
2. Server calls `create_boost_order` with an idempotency key; DB verifies product, price, duration, eligibility and duplicate order.
3. Server creates a PayPal Orders v2 order with `custom_id` and `reference_id` = internal UUID, US$1.99 USD.
4. Server binds the PayPal order ID with `attach_paypal_order`.
5. Browser goes to PayPal’s approval URL.
6. PayPal returns to `/api/payments/paypal/return?token=...`.
7. Server captures the order, verifies:
   - capture status `COMPLETED`;
   - amount exactly 199 minor units;
   - currency USD;
   - PayPal order ID matches;
   - merchant/payee ID matches configured merchant.
8. Server calls `finalize_boost_order`; this is idempotent, writes the transaction, grants the 168-hour entitlement and queues it.
9. Webhook `PAYMENT.CAPTURE.COMPLETED` is a backup and uses the same idempotent finalize path.
10. Refund/chargeback webhooks call `refund_boost_order`, which revokes the entitlement and reconciles the queue.

## 3. Security

- No entitlement from a front-end redirect alone.
- No activation from a client-supplied amount, screenshot or arbitrary capture ID.
- PayPal webhook signature verified via `/v1/notifications/verify-webhook-signature` using the configured webhook ID.
- Webhook event IDs stored with a unique constraint.
- Capture/refund RPCs are service-role only.
- Live mode requires both `PAYPAL_ENV=live` and `PAYPAL_LIVE_APPROVED=true`.
- Client secret, webhook ID and merchant ID stay server-side.
- The current readiness returns `configured:false` because no credentials exist.

## 4. Existing hosted checkout observed

A PayPal NCP hosted page was inspected:

`https://www.paypal.com/ncp/payment/R32FDGJCJL2TW`

Observed:
- “Membresía CitaFuego”
- US$1.99 USD
- one-time payment, no automatic renewal
- PayPal, Apple Pay, Debit/Credit Card
- no visible Google Pay
- no per-user server binding/webhook in the page

**Decision:** this page is useful as a convenience/manual fallback, but it is **not** wired to automatic entitlement because it cannot prove which CitaFuego user paid. The Orders API is the automatic path. A manual fallback must be reviewed by an operator and must not be presented as instant activation.

## 5. Environment

```env
PAYPAL_ENV=sandbox
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_WEBHOOK_ID=
PAYPAL_MERCHANT_ID=
PAYPAL_LIVE_APPROVED=false
```

`PAYPAL_CLIENT_ID` is also needed publicly if a future PayPal JS SDK/Google Pay integration is added. Do not expose the secret.

## 6. Sandbox test plan

1. Create/confirm a PayPal Developer app in Sandbox.
2. Create a sandbox merchant and buyer; record merchant ID.
3. Configure webhook URL `https://citafuego.com/api/payments/paypal/webhook` and subscribe:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.CAPTURE.REFUNDED`
   - `PAYMENT.CAPTURE.REVERSED`
   - `CHECKOUT.ORDER.APPROVED`
4. Set the four credentials and `PAYPAL_ENV=sandbox`.
5. Apply the DB migration and create an isolated test account (marked as a commercial test account).
6. Create order → approve → return → capture → confirm 168h entitlement.
7. Replay webhook → confirm no duplicate.
8. Send wrong amount/currency/merchant in a controlled test stub → confirm rejection.
9. Refund → confirm revocation and queue reconciliation.
10. Simulate duplicate/cancel/failed capture.
11. Record actual PayPal order/capture IDs in the test report (mask buyer PII).

## 7. Production gates

- [ ] PayPal merchant account approved for online dating and digital services.
- [ ] Peru/merchant country eligibility confirmed.
- [ ] Webhook ID and merchant ID configured.
- [ ] Sandbox end-to-end passes.
- [ ] Owner explicitly authorizes a small real-money test.
- [ ] Refund tested.
- [ ] Legal/consumer pages and operator identity complete.
- [ ] Monitoring and reconciliation alerting active.

## 8. Current blocker

No PayPal client id/secret/webhook/merchant id are present. `/api/payments/paypal/readiness` returns all false. The UI keeps the buy button disabled. No charge can occur.
