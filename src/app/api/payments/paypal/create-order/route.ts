import { freeAccess, freeAccessResponse } from '@/lib/features/free-access';
import { requireModuleEnabled } from '@/lib/features/modules';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { createPaypalOrder, PaypalError } from '@/lib/paypal/client';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { getSupabaseServerSecret } from '@/lib/supabase/service';
import { CommercialError } from '@/lib/commercial/payments';

export const dynamic = 'force-dynamic';

const schema = z.object({
  idempotencyKey: z.string().trim().min(8).max(180).regex(/^[A-Za-z0-9._:-]+$/).optional(),
});

function failure(code: string, status: number) {
  return NextResponse.json({ error: code }, { status, headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  if (freeAccess) return freeAccessResponse();

  const gate = await requireModuleEnabled('PAID_BOOST_ENABLED');
  if (!gate.ok) return gate.response;
  const userId = await getAuthenticatedUserId();
  if (!userId) return failure('not_authenticated', 401);

  const readiness = getPaypalReadiness();
  if (!readiness.checkoutAllowed || !getSupabaseServerSecret()) return failure('paypal_not_configured', 503);

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return failure('invalid_request', 400);

  const idempotencyKey = parsed.data.idempotencyKey
    ?? `boost-${userId.slice(0, 8)}-${crypto.randomUUID()}`;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_boost_order', { p_idempotency_key: idempotencyKey });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return failure('migration_pending', 503);
    if (error.message.includes('immutable_product_mismatch')) return failure('product_terms_mismatch', 409);
    return failure('order_creation_failed', 409);
  }

  const order = data as {
    ok?: boolean;
    error?: string;
    orderId?: string;
    status?: string;
    providerOrderId?: string | null;
  };
  if (!order?.ok || !order.orderId) return failure(order?.error ?? 'not_eligible', 409);

  const origin = new URL(request.url).origin;
  try {
    const paypal = await createPaypalOrder({
      internalOrderId: order.orderId,
      amountMinor: 199,
      currency: 'USD',
      returnUrl: `${origin}/api/payments/paypal/return`,
      cancelUrl: `${origin}/me/boost?payment=cancelled`,
    });
    const attached = await supabase.rpc('attach_paypal_order', {
      p_order: order.orderId,
      p_provider_order_id: paypal.order.id,
    });
    if (attached.error) return failure('provider_order_binding_failed', 503);
    return NextResponse.json({
      ok: true,
      orderId: order.orderId,
      paypalOrderId: paypal.order.id,
      approveUrl: paypal.approveUrl,
      amountMinor: 199,
      currency: 'USD',
      environment: readiness.environment,
    }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof PaypalError) return failure(error.code, error.status);
    if (error instanceof CommercialError) return failure(error.code, error.status);
    return failure('paypal_unavailable', 503);
  }
}
