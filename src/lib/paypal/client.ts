import 'server-only';
import { getPaypalConfiguration, type PaypalConfiguration } from './config';

export class PaypalError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(message: string, status = 502, code = 'paypal_error', details: unknown = null) {
    super(message);
    this.name = 'PaypalError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type TokenCache = { key: string; token: string; expiresAt: number };
const globalCache = globalThis as typeof globalThis & { __citafuegoPaypalToken?: TokenCache };

async function readJson(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text.slice(0, 1000) };
  }
}

async function accessToken(config: PaypalConfiguration) {
  const key = `${config.environment}:${config.clientId}`;
  const cached = globalCache.__citafuegoPaypalToken;
  if (cached && cached.key === key && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const response = await fetch(`${config.baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  });
  const body = await readJson(response);
  if (!response.ok || typeof body.access_token !== 'string') {
    throw new PaypalError('No pudimos autenticar con PayPal.', 503, 'paypal_auth_failed');
  }
  const expiresIn = Number(body.expires_in ?? 300);
  globalCache.__citafuegoPaypalToken = {
    key,
    token: body.access_token,
    expiresAt: Date.now() + Math.max(60, expiresIn) * 1000,
  };
  return body.access_token as string;
}

function requireConfig() {
  const config = getPaypalConfiguration();
  if (!config) throw new PaypalError('PayPal no está configurado.', 503, 'paypal_not_configured');
  return config;
}

export type PaypalOrder = {
  id: string;
  status: string;
  links?: Array<{ href?: string; rel?: string; method?: string }>;
  purchase_units?: Array<Record<string, unknown>>;
};

export async function createPaypalOrder(input: {
  internalOrderId: string;
  amountMinor: number;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ order: PaypalOrder; approveUrl: string }> {
  if (input.amountMinor !== 199 || input.currency !== 'USD') {
    throw new PaypalError('Importe no autorizado.', 409, 'amount_mismatch');
  }
  const config = requireConfig();
  const token = await accessToken(config);
  const amount = (input.amountMinor / 100).toFixed(2);
  const response = await fetch(`${config.baseUrl}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'PayPal-Request-Id': `cf-boost-${input.internalOrderId}`,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: input.internalOrderId,
        custom_id: input.internalOrderId,
        invoice_id: `CF-${input.internalOrderId}`.slice(0, 127),
        description: 'CitaFuego Impulso de perfil – 7 días',
        amount: {
          currency_code: 'USD',
          value: amount,
          breakdown: { item_total: { currency_code: 'USD', value: amount } },
        },
        items: [{
          name: 'Impulso de perfil – 7 días',
          description: 'Visibilidad adicional durante 168 horas. Pago único, sin renovación automática.',
          quantity: '1',
          category: 'DIGITAL_GOODS',
          unit_amount: { currency_code: 'USD', value: amount },
        }],
      }],
      application_context: {
        brand_name: 'CitaFuego',
        locale: 'es-PE',
        landing_page: 'LOGIN',
        shipping_preference: 'NO_SHIPPING',
        user_action: 'PAY_NOW',
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  });
  const body = await readJson(response) as PaypalOrder & { name?: string; message?: string };
  if (!response.ok || !body.id) {
    throw new PaypalError('PayPal no pudo crear la orden.', 502, 'paypal_create_failed');
  }
  const approveUrl = body.links?.find((link) => link.rel === 'approve' || link.rel === 'payer-action')?.href;
  if (!approveUrl) throw new PaypalError('PayPal no devolvió un enlace de aprobación.', 502, 'paypal_approve_link_missing');
  return { order: body, approveUrl };
}

export async function getPaypalOrder(paypalOrderId: string): Promise<PaypalOrder> {
  const config = requireConfig();
  const token = await accessToken(config);
  const response = await fetch(`${config.baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  });
  const body = await readJson(response) as PaypalOrder;
  if (!response.ok || !body.id) throw new PaypalError('No pudimos consultar la orden de PayPal.', 502, 'paypal_order_lookup_failed');
  return body;
}

export async function capturePaypalOrder(paypalOrderId: string): Promise<PaypalOrder> {
  const config = requireConfig();
  const token = await accessToken(config);
  const response = await fetch(`${config.baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'PayPal-Request-Id': `cf-capture-${paypalOrderId}`.slice(0, 108),
      Prefer: 'return=representation',
    },
    body: '{}',
    signal: AbortSignal.timeout(25_000),
    cache: 'no-store',
  });
  const body = await readJson(response) as PaypalOrder & { details?: Array<{ issue?: string }> };
  if (!response.ok) {
    const issue = body.details?.[0]?.issue;
    if (issue === 'ORDER_ALREADY_CAPTURED') {
      return getPaypalOrder(paypalOrderId);
    }
    throw new PaypalError('PayPal no pudo capturar el pago.', 502, 'paypal_capture_failed');
  }
  return body;
}

export function extractCapture(order: PaypalOrder) {
  const unit = order.purchase_units?.[0] as Record<string, unknown> | undefined;
  const payments = unit?.payments as { captures?: Array<Record<string, unknown>> } | undefined;
  const capture = payments?.captures?.[0];
  if (!capture) return null;
  const amount = capture.amount as { currency_code?: string; value?: string } | undefined;
  const payee = (capture.payee ?? unit?.payee) as { merchant_id?: string; email_address?: string } | undefined;
  return {
    id: String(capture.id ?? ''),
    status: String(capture.status ?? ''),
    amountMinor: Math.round(Number(amount?.value ?? 0) * 100),
    currency: String(amount?.currency_code ?? ''),
    payeeMerchantId: typeof payee?.merchant_id === 'string' ? payee.merchant_id : null,
    customId: typeof capture.custom_id === 'string' ? capture.custom_id : null,
    invoiceId: typeof capture.invoice_id === 'string' ? capture.invoice_id : null,
    orderId: String((capture.supplementary_data as { related_ids?: { order_id?: string } } | undefined)?.related_ids?.order_id ?? order.id),
  };
}

export function extractRelatedOrderId(resource: Record<string, unknown>): string | null {
  const related = (resource.supplementary_data as { related_ids?: { order_id?: string } } | undefined)?.related_ids?.order_id;
  if (typeof related === 'string' && related) return related;
  const custom = resource.custom_id;
  if (typeof custom === 'string' && custom) return custom;
  return null;
}

export async function verifyPaypalWebhook(input: {
  headers: Headers;
  rawBody: string;
  webhookId?: string;
}): Promise<{ verified: boolean; event: Record<string, unknown> }> {
  const config = requireConfig();
  const webhookId=input.webhookId??config.webhookId;
  if (!webhookId) throw new PaypalError('Webhook de PayPal no configurado.', 503, 'paypal_webhook_not_configured');
  let event: Record<string, unknown>;
  try {
    event = JSON.parse(input.rawBody) as Record<string, unknown>;
  } catch {
    throw new PaypalError('Webhook inválido.', 400, 'invalid_webhook_body');
  }
  const transmissionId = input.headers.get('paypal-transmission-id') ?? '';
  const transmissionTime = input.headers.get('paypal-transmission-time') ?? '';
  const certUrl = input.headers.get('paypal-cert-url') ?? '';
  const authAlgo = input.headers.get('paypal-auth-algo') ?? '';
  const transmissionSig = input.headers.get('paypal-transmission-sig') ?? '';
  if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
    throw new PaypalError('Faltan cabeceras de firma de PayPal.', 400, 'missing_webhook_signature_headers');
  }
  if (!/^https:\/\/api\.paypal\.com\/v1\/notifications\/certs\//.test(certUrl) && !/^https:\/\/api\.sandbox\.paypal\.com\/v1\/notifications\/certs\//.test(certUrl)) {
    throw new PaypalError('Certificado de webhook no confiable.', 400, 'untrusted_webhook_certificate');
  }
  const token = await accessToken(config);
  const response = await fetch(`${config.baseUrl}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: webhookId,
      webhook_event: event,
    }),
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  });
  const body = await readJson(response);
  const verified = Boolean(response.ok && body.verification_status === 'SUCCESS');
  return { verified, event };
}


export async function createPaypalShopOrder(orderId:string,amountMinor:number,returnUrl:string) {
  if (!Number.isSafeInteger(amountMinor)||amountMinor<=0) throw Error('invalid_order_amount');
  const config=requireConfig();
  const token=await accessToken(config);
  const amount=(amountMinor/100).toFixed(2);
  const response=await fetch(config.baseUrl+'/v2/checkout/orders',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','PayPal-Request-Id':orderId},
    body:JSON.stringify({
      intent:'CAPTURE',
      purchase_units:[{reference_id:orderId,custom_id:orderId,amount:{currency_code:'USD',value:amount}}],
      payment_source:{paypal:{experience_context:{shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW',
        return_url:returnUrl,cancel_url:returnUrl}}},
    }),
    signal:AbortSignal.timeout(20000),cache:'no-store',redirect:'error',
  });
  const order=await readJson(response) as PaypalOrder;
  const url=order.links?.find(link=>link.rel==='approve'||link.rel==='payer-action')?.href;
  if(!response.ok||!/^[A-Z0-9]{10,32}$/.test(order.id)||!url) throw Error('paypal_order_unavailable');
  return {id:order.id,url};
}
