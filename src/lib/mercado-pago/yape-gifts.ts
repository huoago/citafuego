import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { getYapeConfiguration } from './yape';
import { requireServiceRole } from '@/lib/commercial/payments';
import { GIFT_PRODUCTS } from '@/lib/gifts/catalog';
import { storeYapeAccounting } from '@/lib/payments/operations';

const giftReferencePrefix = 'cf-gift-yape:';

export function giftYapeProductAmount(sku: string): number | null {
  return GIFT_PRODUCTS.find((product) => product.sku === sku)?.amountMinor ?? null;
}

const paymentSchema = z.object({
  id: z.union([z.number().int().safe().positive().transform(String), z.string().regex(/^\d{1,24}$/)]),
  status: z.enum(['approved', 'pending', 'in_process', 'authorized', 'in_mediation', 'rejected', 'cancelled', 'refunded', 'charged_back']),
  live_mode: z.boolean(),
  collector_id: z.union([z.number().transform(String), z.string()]),
  payment_method_id: z.literal('yape'),
  currency_id: z.literal('PEN'),
  transaction_amount: z.number(),
  transaction_amount_refunded: z.number().nonnegative().optional(),
  external_reference: z.string().nullable().optional(),
});

type Configuration = NonNullable<ReturnType<typeof getYapeConfiguration>>;

export class YapeGiftRejected extends Error {}

export async function createYapeGiftPayment(config: Configuration, orderId: string, token: string, email: string, amountMinor: number, description: string) {
  const response = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': orderId,
    },
    body: JSON.stringify({
      token,
      transaction_amount: amountMinor / 100,
      description,
      installments: 1,
      payment_method_id: 'yape',
      notification_url: 'https://citafuego.com/api/gifts/payments/yape/webhook',
      payer: { email },
      external_reference: `${giftReferencePrefix}${orderId}`,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json().catch(() => null);
  const payment = z.object({ id: z.union([z.number().transform(String), z.string()]) }).safeParse(body);
  if (payment.success) return String(payment.data.id);
  if (response.status === 400 || response.status === 422) throw new YapeGiftRejected('yape_rejected');
  throw new Error('yape_provider_unavailable');
}

export async function reconcileGiftYapePayment(config: Configuration, paymentId: string, expectedOrderId?: string) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('yape_payment_lookup_failed');
  const body: unknown = await response.json();
  const reference = z.object({ external_reference: z.string().nullable().optional() }).parse(body).external_reference;
  if (!reference?.startsWith(giftReferencePrefix)) {
    if (expectedOrderId) throw new Error('yape_order_mismatch');
    return 'ignored';
  }
  const orderId = z.string().uuid().parse(reference.slice(giftReferencePrefix.length));
  const payment = paymentSchema.parse(body);
  if ((expectedOrderId && orderId !== expectedOrderId) || payment.id !== paymentId ||
    payment.collector_id !== config.collectorId || payment.live_mode !== config.live) {
    throw new Error('yape_payment_mismatch');
  }
  const amountMinor = Math.round(payment.transaction_amount * 100);
  const refunded = Math.round((payment.transaction_amount_refunded ?? 0) * 100);

  const service = requireServiceRole();
  const { data, error } = await service.rpc('reconcile_gift_yape_payment', {
    p_order: orderId,
    p_payment_id: payment.id,
    p_status: payment.status,
    p_amount: amountMinor,
    p_refunded: refunded,
  });
  if (error || (expectedOrderId && data === 'not_found') || typeof data !== 'string') {
    throw new Error('yape_reconciliation_failed');
  }
  if (config.live && data !== 'not_found') {
    await storeYapeAccounting(service,orderId,body,{id:payment.id,collectorId:config.collectorId,live:true,references:[reference],amountMinor})
      .catch(()=>{ /* Approved gift delivery is independent of the financial observation. */ });
  }
  return data;
}

export function verifyGiftYapeNotification(request: Request, paymentId: string, secret: string) {
  const requestId = request.headers.get('x-request-id');
  const parts = Object.fromEntries((request.headers.get('x-signature') ?? '').split(',').map((part) => part.trim().split('=', 2)));
  const timestamp = parts.ts ?? '';
  const supplied = parts.v1 ?? '';
  if (!requestId || !/^\d{10,16}$/.test(timestamp) || !/^[0-9a-f]{64}$/i.test(supplied)) return false;
  const manifest = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(supplied, 'hex'));
}
