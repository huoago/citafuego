# Google Pay Integration — Readiness and Decision

**Status:** not enabled. No Google Pay button is shipped.
**Reason:** the available PayPal merchant checkout does not expose Google Pay, and no Google Pay merchant/provider approval or API credentials are available in this workspace.

## 1. What was checked

### Existing PayPal merchant checkout

A real PayPal hosted payment page was inspected on 2026-11-30 at:

`https://www.paypal.com/ncp/payment/R32FDGJCJL2TW`

Observed on the rendered page:

- Product label: **Membresía CitaFuego**
- Price: **US$1.99 USD**
- Text: “Pago único por [beneficio real] durante [periodo]. No se renueva automáticamente.”
- Payment options: **PayPal**, **Apple Pay**, and **Debit or Credit Card**.
- No Google Pay option was visible.
- The page did not expose a server-side order binding, webhook receipt or per-user custom field that CitaFuego can verify.

This is useful as a human-readable example, but it is not a substitute for a per-user, server-verified BOOST_7D order. It was not embedded as an automatic activation path.

### Repository

The existing PayPal Orders v2 integration is in:

- `src/lib/paypal/client.ts`
- `src/lib/paypal/config.ts`
- `src/app/api/payments/paypal/*`
- `src/lib/commercial/payments.ts`

It creates a PayPal order with `custom_id` = internal order UUID, captures it server-side, verifies the amount/currency, capture status, PayPal order ID and merchant ID, and only then calls the service-role-only `finalize_boost_order` RPC. The webhook verifies the PayPal signature before processing.

## 2. Why Google Pay is not live

1. **No verified Google Pay merchant eligibility.** The owner must confirm the PayPal account country, business approval, digital-goods eligibility and Google Pay availability in the PayPal merchant tools. A public page is not proof of eligibility.
2. **The existing hosted checkout did not show Google Pay.** It showed PayPal, Apple Pay and card. This is evidence only for that checkout, not a permanent statement about the account.
3. **No Google Pay & Wallet Console merchant ID / provider configuration** is present.
4. **No PayPal client credentials** are configured in this environment, so a PayPal JS SDK Google Pay flow cannot be loaded or tested.
5. Shipping a fake Google Pay button would violate the requirement that unavailable methods stay hidden.

## 3. Safe implementation path when eligible

1. Confirm the merchant account and product category are approved for Google Pay and digital services; record the approval reference and date.
2. In Google Pay & Wallet Console, register the business, get the Merchant ID, add `citafuego.com`, and complete the provider integration.
3. In PayPal merchant tools, enable Google Pay for the same business account if PayPal is the provider. Confirm USD and Peru eligibility in writing.
4. Add public configuration:
   - `NEXT_PUBLIC_PAYPAL_CLIENT_ID` (public, not the secret)
   - `NEXT_PUBLIC_GOOGLE_PAY_ENABLED=false` until approved
   - server `GOOGLE_PAY_MERCHANT_ID`
   - `GOOGLE_PAY_ENVIRONMENT=TEST` then `PRODUCTION`
5. Add the PayPal JS SDK with `components=googlepay&enable-funding=googlepay&currency=USD`.
6. Use `paypal.Googlepay().config()` / the official Google Pay payments client to determine eligibility on the actual device.
7. Create the internal order with the same `create_boost_order` RPC, create the PayPal order with the same amount/currency and `custom_id`, confirm the Google Pay payment method, then capture on the server with the same `finalize_boost_order` RPC.
8. Hide the button automatically when the SDK, device or merchant is not eligible; fall back to the existing PayPal button.
9. Test in the Google Pay TEST environment, then complete a small real transaction only after explicit owner authorization.
10. Verify the webhook signature, amount, currency, merchant ID, duplicate event handling and refund/chargeback path.

## 4. Acceptance criteria

- [ ] Google Pay merchant eligibility documented.
- [ ] Domain and Merchant ID configured.
- [ ] Button renders only when `paypal.Googlepay().config()` succeeds.
- [ ] Same internal order and entitlement queue as PayPal.
- [ ] Server-side capture and merchant verification.
- [ ] No card data stored by CitaFuego.
- [ ] Duplicate webhook does not duplicate the 168-hour entitlement.
- [ ] Refund/chargeback revokes the entitlement.
- [ ] Mobile Chrome and supported devices tested.
- [ ] Owner explicitly authorizes real-money testing.

## 5. Current user-facing behavior

`/boost` shows PayPal only. It does **not** show a disabled or fake Google Pay button. If the owner wants the static PayPal NCP link used as a convenience fallback, it must be treated as a manual-review payment, not as automatic entitlement, until a provider webhook/order binding exists.
