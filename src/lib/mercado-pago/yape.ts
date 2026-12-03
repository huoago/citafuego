import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { requireServiceRole } from '@/lib/commercial/payments';

export const yapePriceMinor = 699;

export function getYapeConfiguration() {
  const publicKey = process.env.MERCADO_PAGO_YAPE_PUBLIC_KEY?.trim();
  const accessToken = process.env.MERCADO_PAGO_YAPE_ACCESS_TOKEN?.trim();
  const webhookSecret = process.env.MERCADO_PAGO_YAPE_WEBHOOK_SECRET?.trim();
  const collectorId = process.env.MERCADO_PAGO_YAPE_COLLECTOR_ID?.trim();
  const live = process.env.MERCADO_PAGO_YAPE_ENV === 'live';
  if (!publicKey || !accessToken || !webhookSecret || !collectorId || !/^\d+$/.test(collectorId)) return null;
  if (live && process.env.MERCADO_PAGO_YAPE_LIVE_APPROVED !== 'true') return null;
  if (!live && (process.env.VERCEL_ENV === 'production' || !accessToken.startsWith('TEST-'))) return null;
  if (live && accessToken.startsWith('TEST-')) return null;
  return { publicKey, accessToken, webhookSecret, collectorId, live };
}

type Configuration = NonNullable<ReturnType<typeof getYapeConfiguration>>;
const paymentIdSchema = z.union([z.number().int().safe().positive().transform(String), z.string().regex(/^\d{1,24}$/)]);
const paymentSchema = z.object({
  id: paymentIdSchema,
  status: z.enum(['approved', 'pending', 'in_process', 'authorized', 'in_mediation', 'rejected', 'cancelled', 'refunded', 'charged_back']),
  live_mode: z.boolean(),
  collector_id: paymentIdSchema,
  payment_method_id: z.literal('yape'),
  currency_id: z.literal('PEN'),
  transaction_amount: z.number(),
  transaction_amount_refunded: z.number().nonnegative().optional(),
  external_reference: z.string().nullable().optional(),
});
const boostReferencePrefix = 'cf-boost-yape:';
const currencyAmount = yapePriceMinor / 100;

export async function createYapePayment(config: Configuration, orderId: string, token: string, email: string) {
  const response = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': orderId,
    },
    body: JSON.stringify({
      token,
      transaction_amount: currencyAmount,
      description: 'CitaFuego Impulso de perfil – 7 días',
      installments: 1,
      payment_method_id: 'yape',
      payer: { email },
      external_reference: `${boostReferencePrefix}${orderId}`,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json().catch(() => null);
  const payment = z.object({ id: paymentIdSchema }).safeParse(body);
  if (payment.success) return payment.data.id;
  throw new Error('yape_provider_unavailable');
}

export function verifyYapeNotification(request: Request, paymentId: string, secret: string) {
  const requestId = request.headers.get('x-request-id');
  const parts = Object.fromEntries((request.headers.get('x-signature') ?? '').split(',').map((part) => part.trim().split('=', 2)));
  const timestamp = parts.ts ?? '';
  const supplied = parts.v1 ?? '';
  if (!requestId || !/^\d{10,16}$/.test(timestamp) || !/^[0-9a-f]{64}$/i.test(supplied)) return false;
  const manifest = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(supplied, 'hex'));
}

export async function reconcileYapePayment(config: Configuration, paymentId: string, expectedOrderId?: string) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('yape_payment_lookup_failed');
  const body: unknown = await response.json();
  const reference = z.object({ external_reference: z.string().nullable().optional() }).parse(body).external_reference;
  if (!reference?.startsWith(boostReferencePrefix)) {
    if (expectedOrderId) throw new Error('yape_order_mismatch');
    return 'ignored';
  }
  const orderId = z.string().uuid().parse(reference.slice(boostReferencePrefix.length));
  const payment = paymentSchema.parse(body);
  if ((expectedOrderId && orderId !== expectedOrderId) || payment.id !== paymentId ||
    payment.collector_id !== config.collectorId || payment.live_mode !== config.live ||
    Math.round(payment.transaction_amount * 100) !== yapePriceMinor) {
    throw new Error('yape_payment_mismatch');
  }

  const service = requireServiceRole();
  const { data, error } = await service.rpc('reconcile_yape_boost_payment', {
    p_order: orderId,
    p_payment_id: payment.id,
    p_status: payment.status,
    p_amount: yapePriceMinor,
    p_refunded: Math.round((payment.transaction_amount_refunded ?? 0) * 100),
  });
  if (error || (expectedOrderId && data === 'not_found') || typeof data !== 'string') {
    throw new Error('yape_reconciliation_failed');
  }
  return data;
}
