import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';
import { capturePaypalOrder, extractCapture, getPaypalOrder, type PaypalOrder } from '@/lib/paypal/client';
import { getPaypalConfiguration } from '@/lib/paypal/config';

export class CommercialError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, status = 400, message = code) {
    super(message);
    this.name = 'CommercialError';
    this.code = code;
    this.status = status;
  }
}

export type InternalOrder = {
  id: string;
  user_id: string;
  product_id: string;
  provider: string;
  provider_order_id: string | null;
  amount_minor: number;
  currency: string;
  status: string;
};

export async function getOwnOrder(orderId: string): Promise<InternalOrder> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('payment_orders')
    .select('id,user_id,product_id,provider,provider_order_id,amount_minor,currency,status')
    .eq('id', orderId)
    .maybeSingle();
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) throw new CommercialError('migration_pending', 503);
    throw new CommercialError('order_lookup_failed', 503);
  }
  if (!data) throw new CommercialError('order_not_found', 404);
  return data as InternalOrder;
}

export function requireServiceRole() {
  if (!getSupabaseServerSecret()) throw new CommercialError('service_role_not_configured', 503);
  return createServiceClient();
}

export async function captureInternalOrder(order: InternalOrder) {
  if (order.provider !== 'paypal') throw new CommercialError('provider_order_mismatch', 409);
  if (order.status === 'captured') return { ok: true, alreadyCaptured: true, orderId: order.id };
  if (!order.provider_order_id) throw new CommercialError('provider_order_missing', 409);
  requireServiceRole();
  const paypal = await getPaypalOrder(order.provider_order_id);
  verifyPaypalOrder(order, paypal);
  const captured = paypal.status === 'COMPLETED' ? paypal : await capturePaypalOrder(order.provider_order_id);
  return finalizePaypalCapture(order, captured);
}

function verifyPaypalOrder(order: InternalOrder, paypal: PaypalOrder) {
  if (order.provider !== 'paypal' || order.amount_minor !== 199 || order.currency !== 'USD' || order.product_id !== 'BOOST_7D') {
    throw new CommercialError('order_terms_mismatch', 409);
  }
  if (!order.provider_order_id || paypal.id !== order.provider_order_id) {
    throw new CommercialError('provider_order_mismatch', 409);
  }
  const unit = paypal.purchase_units?.[0];
  const payee = unit?.payee as { merchant_id?: string } | undefined;
  const amount = unit?.amount as { currency_code?: string; value?: string } | undefined;
  if (unit?.custom_id !== order.id || amount?.currency_code !== order.currency ||
    Math.round(Number(amount.value) * 100) !== order.amount_minor) {
    throw new CommercialError('provider_order_mismatch', 409);
  }
  const merchantId = getPaypalConfiguration()?.merchantId;
  if (!merchantId || payee?.merchant_id !== merchantId) throw new CommercialError('merchant_mismatch', 409);
}

export async function finalizePaypalCapture(order: InternalOrder, paypal: PaypalOrder) {
  if (order.status === 'captured') return { ok: true, alreadyCaptured: true, orderId: order.id };
  const service = requireServiceRole();
  verifyPaypalOrder(order, paypal);
  const capture = extractCapture(paypal);
  if (!capture || !capture.id) throw new CommercialError('capture_not_found', 502);
  if (capture.status !== 'COMPLETED') throw new CommercialError('capture_not_completed', 409);
  if (capture.amountMinor !== 199 || capture.currency !== 'USD') throw new CommercialError('amount_mismatch', 409);
  if (paypal.id !== order.provider_order_id || capture.orderId !== order.provider_order_id) {
    throw new CommercialError('provider_order_mismatch', 409);
  }
  if (capture.customId && capture.customId !== order.id) throw new CommercialError('provider_order_mismatch', 409);
  const config = getPaypalConfiguration();
  if (!config?.merchantId || !capture.payeeMerchantId || capture.payeeMerchantId !== config.merchantId) {
    throw new CommercialError('merchant_mismatch', 409);
  }

  const { data, error } = await service.rpc('finalize_boost_order', {
    p_order: order.id,
    p_provider_order_id: order.provider_order_id,
    p_capture_id: capture.id,
    p_amount_minor: capture.amountMinor,
    p_currency: capture.currency,
    p_provider_status: capture.status,
    p_payload: {
      paypalOrderId: paypal.id,
      paypalOrderStatus: paypal.status,
      captureId: capture.id,
      captureStatus: capture.status,
    },
  });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) throw new CommercialError('migration_pending', 503);
    throw new CommercialError('entitlement_grant_failed', 503);
  }
  return { ...(data as Record<string, unknown>), orderId: order.id };
}
