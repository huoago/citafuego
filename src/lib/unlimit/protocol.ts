import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

export const unlimitPaymentId = z.string().regex(/^[0-9]{1,32}$/);
export const unlimitOrderId = z.string().uuid();

export function unlimitEndpoint(environment: 'sandbox' | 'production') {
  return environment === 'production' ? 'https://cardpay.com' : 'https://sandbox.cardpay.com';
}

export function validUnlimitSignature(raw: Uint8Array, header: string | null, secret: string) {
  if (!header || !/^[0-9a-f]{128}$/i.test(header) || !secret || !raw.byteLength) return false;
  const calculated = createHash('sha512').update(raw).update(secret, 'utf8').digest();
  return timingSafeEqual(calculated, Buffer.from(header, 'hex'));
}

export function penMinor(value: string | number) {
  const raw = String(value);
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(raw)) throw new Error('unlimit_invalid_amount');
  const [whole, fraction = ''] = raw.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function verifyUnlimitPayment(
  response: unknown, expected: { paymentId: string; orderId: string; amountMinor: number },
) {
  const payment = z.object({
    merchant_order: z.object({ id: unlimitOrderId }),
    payment_method: z.literal('BANKCARD'),
    payment_data: z.object({
      id: unlimitPaymentId,
      amount: z.union([z.string(), z.number()]),
      currency: z.literal('PEN'),
      status: z.string(),
    }),
  }).parse(response);
  if (
    payment.merchant_order.id !== expected.orderId ||
    payment.payment_data.id !== expected.paymentId ||
    penMinor(payment.payment_data.amount) !== expected.amountMinor
  ) throw new Error('unlimit_payment_mismatch');
  return { status: payment.payment_data.status, captured: payment.payment_data.status === 'COMPLETED' };
}

export function readUnlimitRedirect(value: string, endpoint: string) {
  const link = new URL(value);
  if (link.origin !== endpoint || link.username || link.password || !link.pathname.startsWith('/MI/')) {
    throw new Error('unlimit_untrusted_redirect');
  }
  return link.href;
}
