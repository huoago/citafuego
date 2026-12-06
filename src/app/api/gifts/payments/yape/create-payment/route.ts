import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getYapeConfiguration, } from '@/lib/mercado-pago/yape';
import { createYapeGiftPayment, giftYapeProductAmount } from '@/lib/mercado-pago/yape-gifts';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { giftCheckoutEnabled } from '@/lib/gifts/catalog';

export const dynamic = 'force-dynamic';

const schema = z.object({
  sku: z.string().regex(/^[A-Z0-9_]{3,64}$/),
  expectedAmountMinor: z.number().int().positive().optional(),
  projectId: z.string().uuid(),
  creatorToken: z.string().min(8).max(128),
  session: z.string().min(1).max(128).optional(),
  token: z.string().trim().min(8).max(256),      // Mercado Pago yape payment token (from the front-end)
  email: z.string().trim().email().max(254),
  idempotencyKey: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'invalid_origin' }, { status: 403 });
  const config = getYapeConfiguration();
  if (!config) return NextResponse.json({ error: 'yape_not_configured' }, { status: 503 });

  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  if (!giftCheckoutEnabled(input.data.sku)) return NextResponse.json({ error: 'sku_unavailable' }, { status: 409 });
  const amount = giftYapeProductAmount(input.data.sku);
  if (amount === null) return NextResponse.json({ error: 'sku_unavailable' }, { status: 404 });
  if (input.data.expectedAmountMinor !== amount) return NextResponse.json({ error: 'price_mismatch' }, { status: 409 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_gift_order_anon', {
    p_sku: input.data.sku,
    p_idempotency_key: input.data.idempotencyKey,
    p_project_id: input.data.projectId,
    p_creator_token: input.data.creatorToken,
    p_session: input.data.session ?? 'anon',
  });
  if (error) return NextResponse.json({ error: 'order_creation_failed' }, { status: 503 });
  const order = data as { ok?: boolean; error?: string; orderId?: string; status?: string; amountMinor?: number; currency?: string; alreadyExists?: boolean } | null;
  if (!order?.ok) return NextResponse.json({ error: order?.error ?? 'order_failed' }, { status: 409 });
  if (order.amountMinor !== amount || order.currency !== 'PEN') return NextResponse.json({ error: 'price_mismatch' }, { status: 409 });

  try {
    const description = `CitaFuego Gifts — ${input.data.sku}`;
    const paymentId = await createYapeGiftPayment(config, order.orderId!, input.data.token, input.data.email, amount, description);
    const { error: linkError } = await createServiceClient().from('gift_orders').update({ provider_order_id: paymentId })
      .eq('id', order.orderId).eq('provider', 'yape').is('provider_order_id', null);
    if (linkError) throw new Error('yape_payment_link_failed');
    return NextResponse.json({ ok: true, orderId: order.orderId, paymentId, amountMinor: amount, currency: 'PEN' });
  } catch {
    return NextResponse.json({ error: 'yape_provider_unavailable' }, { status: 503 });
  }
}
