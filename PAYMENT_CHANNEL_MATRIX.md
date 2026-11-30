# Payment Channel Matrix — CitaFuego BOOST_7D

Product: **Perfil destacado – 7 días** (BOOST_7D). One-time payment. No auto-renewal.

| Channel | Price | Status | Activation path | Blocker |
|---|---|---|---|---|
| PayPal (Orders v2) | US$1.99 | 🚧 code complete, not configured | create-order → capture → webhook (signature verified) → server grant | `PAYPAL_CLIENT_ID/SECRET/WEBHOOK_ID/MERCHANT_ID` + sandbox run + merchant policy confirmation |
| Yape | S/6.99 | 🔒 closed | order + payment-processor callback verified server-side | `YAPE_MERCHANT_ACCOUNT` and verification secret; processor approval for this category |
| Google Pay | — | 🔒 closed | only via an enabled processor (e.g. PayPal button surface) | merchant eligibility for Peru + category approval; the observed PayPal NCP page does not offer Google Pay |
| Apple Pay | — | 🔒 closed | only via enabled processor | same as Google Pay |
| Cards (via PayPal) | US$1.99 | depends on PayPal channel | handled by PayPal | same as PayPal |
| Manual NCP link (`paypal.com/ncp/payment/R32FDGJCJL2TW`) | US$1.99 | ⚠️ manual only | cannot bind user/order/webhook; would require human review before manual grant | not used for automatic entitlement |

## Hard rules

1. No entitlement without a server-verified capture/notification. Frontend success pages, URL params, uploads of screenshots never grant anything.
2. Amount and currency are re-verified server-side (199 minor units USD; S/6.99 PEN for Yape).
3. Every order is idempotent (`idempotency_key`, unique constraints); repeated webhooks do not double-grant.
4. Refunds/chargebacks revoke the corresponding entitlement via the existing `refund_boost_order`/reconcile functions.
5. Purchase protection: below 30 active compatible candidates the buy button is disabled and the free referral path is offered.
6. Payment channels are only enabled when real merchant credentials and a passed sandbox test exist. Readiness endpoints (`/api/payments/paypal/readiness`, `/api/payments/yape/readiness`) expose the true state and never fake it.
