import 'server-only';

export type PaypalEnvironment = 'sandbox' | 'live';

export type PaypalConfiguration = {
  clientId: string;
  clientSecret: string;
  environment: PaypalEnvironment;
  baseUrl: string;
  webhookId: string;
  merchantId: string;
  liveApproved: boolean;
};

function clean(value: string | undefined) {
  return value?.trim() ?? '';
}

/**
 * PayPal production money is fail-closed. Even a live client id/secret is not
 * enough: the owner must explicitly set PAYPAL_ENV=live and
 * PAYPAL_LIVE_APPROVED=true after the merchant review and real-money test are
 * authorised. The default is the Sandbox API.
 */
export function getPaypalConfiguration(): PaypalConfiguration | null {
  const clientId = clean(process.env.PAYPAL_CLIENT_ID);
  const clientSecret = clean(process.env.PAYPAL_CLIENT_SECRET);
  if (!clientId || !clientSecret) return null;

  const requestedLive = clean(process.env.PAYPAL_ENV).toLowerCase() === 'live';
  const liveApproved = clean(process.env.PAYPAL_LIVE_APPROVED).toLowerCase() === 'true';
  const environment: PaypalEnvironment = requestedLive && liveApproved ? 'live' : 'sandbox';

  return {
    clientId,
    clientSecret,
    environment,
    baseUrl: environment === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com',
    webhookId: clean(process.env.PAYPAL_WEBHOOK_ID),
    merchantId: clean(process.env.PAYPAL_MERCHANT_ID),
    liveApproved,
  };
}

export function getPaypalReadiness() {
  const config = getPaypalConfiguration();
  const webhookConfigured = Boolean(config?.webhookId);
  const merchantConfigured = Boolean(config?.merchantId);
  const ready = Boolean(config && webhookConfigured && merchantConfigured);
  const livePaymentAllowed = Boolean(ready && config?.environment === 'live' && config.liveApproved);

  return {
    configured: Boolean(config),
    environment: config?.environment ?? null,
    webhookConfigured,
    merchantConfigured,
    liveApproved: Boolean(config?.liveApproved),
    livePaymentAllowed,
    checkoutAllowed: livePaymentAllowed || Boolean(ready && config?.environment === 'sandbox' && process.env.VERCEL_ENV !== 'production'),
  };
}
