import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { createShopYapePayment } from '@/lib/mercado-pago/yape-shop';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  sku: z.string().regex(/^[A-Z0-9_]{3,64}$/),
  session: z.string().min(1).max(128).optional(),
  token: z.string().trim().min(8).max(256),
  email: z.string().trim().email().max(254),
  idempotencyKey: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'invalid_origin' }, { status: 403 });
  const config = getYapeConfiguration();
  if (!config) return NextResponse.json({ error: 'yape_not_configured' }, { status: 503 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_shop_order', {
    p_sku: input.data.sku, p_idempotency_key: input.data.idempotencyKey, p_session: input.data.session ?? 'anon',
  });
  if (error) return NextResponse.json({ error: 'order_creation_failed' }, { status: 503 });
  const order = data as { ok?: boolean; orderId?: string; amountMinor?: number; currency?: string; alreadyExists?: boolean } | null;
  if (!order?.ok || !order.orderId) return NextResponse.json({ error: 'order_failed' }, { status: 409 });

  try {
    const description = `CitaFuego Shop — ${input.data.sku}`;
    const paymentId = await createShopYapePayment(config, order.orderId, input.data.token, input.data.email, order.amountMinor!, description);
    return NextResponse.json({ ok: true, orderId: order.orderId, paymentId, amountMinor: order.amountMinor, currency: order.currency });
  } catch {
    return NextResponse.json({ error: 'yape_provider_unavailable' }, { status: 503 });
  }
}
