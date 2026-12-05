import 'server-only';
import { z } from 'zod';
import { getYapeConfiguration } from './yape';
import { requireServiceRole } from '@/lib/commercial/payments';
import { storeYapeAccounting } from '@/lib/payments/operations';

const shopReferencePrefix = 'cf-shop-yape:';
type Configuration = NonNullable<ReturnType<typeof getYapeConfiguration>>;

export async function createShopYapePayment(config: Configuration, orderId: string, token: string, email: string, amountMinor: number, description: string) {
  const response = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.accessToken}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': orderId },
    body: JSON.stringify({
      token,
      transaction_amount: amountMinor / 100,
      description,
      installments: 1,
      payment_method_id: 'yape',
      payer: { email },
      notification_url: 'https://citafuego.com/api/shop/checkout/webhook',
      external_reference: `${shopReferencePrefix}${orderId}`,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json().catch(() => null);
  const payment = z.object({ id: z.union([z.number().int().safe().positive().transform(String), z.string().regex(/^\d{1,24}$/)]) }).safeParse(body);
  if (payment.success) return String(payment.data.id);
  throw new Error('yape_provider_unavailable');
}

export async function reconcileShopYapePayment(config: Configuration, paymentId: string, expectedOrderId?: string) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('yape_payment_lookup_failed');
  const body: unknown = await response.json();
  const reference = z.object({ external_reference: z.string().nullable().optional() }).parse(body).external_reference;
  if (!reference?.startsWith(shopReferencePrefix)) {
    if (expectedOrderId) throw new Error('yape_order_mismatch');
    return 'ignored';
  }
  const orderId = z.string().uuid().parse(reference.slice(shopReferencePrefix.length));
  const payment = z.object({
    id: z.union([z.number().int().safe().positive().transform(String), z.string().regex(/^\d{1,24}$/)]),
    status: z.string(),
    currency_id: z.literal('PEN'),
    payment_method_id: z.literal('yape'),
    live_mode: z.boolean(),
    collector_id: z.union([z.number().transform(String), z.string()]),
    transaction_amount: z.number(),
    transaction_amount_refunded: z.number().nonnegative().optional(),
  }).parse(body);
  if ((expectedOrderId && orderId !== expectedOrderId) || payment.id !== paymentId ||
    payment.collector_id !== config.collectorId || payment.live_mode !== config.live) {
    throw new Error('yape_payment_mismatch');
  }
  const amountMinor = Math.round(payment.transaction_amount * 100);
  const refunded = Math.round((payment.transaction_amount_refunded ?? 0) * 100);
  const service = requireServiceRole();
  const { data, error } = await service.rpc('reconcile_shop_yape_payment', {
    p_order: orderId, p_payment_id: payment.id, p_status: payment.status, p_amount: amountMinor, p_refunded: refunded,
  });
  if (error || (expectedOrderId && data === 'not_found') || typeof data !== 'string') throw new Error('yape_reconciliation_failed');
  if (config.live && data !== 'not_found') {
    await storeYapeAccounting(service,orderId,body,{id:payment.id,collectorId:config.collectorId,live:true,references:[reference],amountMinor})
      .catch(()=>{ /* The finance panel can retrieve a missing statement without issuing another entitlement. */ });
  }
  return data;
}
