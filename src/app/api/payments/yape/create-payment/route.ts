import { freeAccess, freeAccessResponse } from '@/lib/features/free-access';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { requireModuleEnabled } from '@/lib/features/modules';
import { createYapePayment, getYapeConfiguration, reconcileYapePayment } from '@/lib/mercado-pago/yape';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

const schema = z.object({
  token: z.string().trim().min(8).max(256),
  email: z.string().trim().email().max(254),
  idempotencyKey: z.string().uuid(),
});
const orderSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(false), error: z.string() }),
  z.object({ ok: z.literal(true), orderId: z.string().uuid(), status: z.string(), providerOrderId: z.string().nullable() }),
]);

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  if (freeAccess) return freeAccessResponse();

  if (request.headers.get('origin') !== new URL(request.url).origin) return reply({ error: 'invalid_origin' }, 403);
  const gate = await requireModuleEnabled('PAID_BOOST_ENABLED');
  if (!gate.ok) return gate.response;
  if (!await getAuthenticatedUserId()) return reply({ error: 'not_authenticated' }, 401);
  const config = getYapeConfiguration();
  if (!config || !getSupabaseServerSecret()) return reply({ error: 'yape_not_configured' }, 503);

  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ error: 'invalid_request' }, 400);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_yape_boost_order', { p_idempotency_key: input.data.idempotencyKey });
  const order = orderSchema.safeParse(data);
  if (error || !order.success) return reply({ error: 'order_creation_failed' }, 503);
  if (!order.data.ok) return reply({ error: order.data.error }, 409);
  const { orderId, providerOrderId, status } = order.data;
  if (['captured', 'refunded', 'chargeback', 'failed'].includes(status)) return reply({ orderId, status });

  try {
    const paymentId = providerOrderId ?? await createYapePayment(config, orderId, input.data.token, input.data.email);
    if (!providerOrderId) {
      const { error: linkError } = await createServiceClient().from('payment_orders').update({ provider_order_id: paymentId })
        .eq('id', orderId).eq('provider', 'yape').is('provider_order_id', null);
      if (linkError) throw new Error('yape_payment_link_failed');
    }
    const reconciled = await reconcileYapePayment(config, paymentId, orderId);
    return reply({ orderId, status: reconciled });
  } catch {
    return reply({ orderId, status: 'processing' }, 202);
  }
}
