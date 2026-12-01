import { requireModuleEnabled } from '@/lib/features/modules';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { captureInternalOrder, CommercialError, getOwnOrder } from '@/lib/commercial/payments';
import { PaypalError } from '@/lib/paypal/client';

export const dynamic = 'force-dynamic';

const schema = z.object({
  orderId: z.string().uuid(),
});

export async function POST(request: Request) {
    const gate = await requireModuleEnabled('PAID_BOOST_ENABLED');
  if (!gate.ok) return gate.response;
const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  try {
    const order = await getOwnOrder(parsed.data.orderId);
    if (order.user_id !== userId) return NextResponse.json({ error: 'order_not_found' }, { status: 404 });
    const result = await captureInternalOrder(order);
    return NextResponse.json({ ok: true, ...result }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof CommercialError) return NextResponse.json({ error: error.code }, { status: error.status });
    if (error instanceof PaypalError) return NextResponse.json({ error: error.code }, { status: error.status });
    return NextResponse.json({ error: 'capture_failed' }, { status: 503 });
  }
}
