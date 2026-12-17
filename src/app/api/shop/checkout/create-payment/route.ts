import { shopFreeAccess as freeAccess, freeAccessResponse } from '@/lib/features/free-access';
import { z } from 'zod';
import { createShopYapePayment, reconcileShopYapePayment } from '@/lib/mercado-pago/yape-shop';
import { createServiceClient } from '@/lib/supabase/service';
import { getShopCheckoutConfiguration } from '@/lib/shop/sales';

export const dynamic = 'force-dynamic';
const schema = z.object({
  skus: z.array(z.string().regex(/^[A-Z0-9_]{3,64}$/)).min(1).max(50),
  session: z.string().uuid(), idempotencyKey: z.string().uuid(),
  token: z.string().trim().min(8).max(256), email: z.string().trim().email().max(254),
  expectedAmountMinor: z.number().int().positive().max(100_000_000),
});
const orderSchema = z.object({
  orderId:z.string().uuid(), amountMinor:z.number().int().positive(),
  status:z.enum(['created','captured','failed','refunded','disputed']), currency:z.literal('PEN'),
});

export async function POST(request: Request) {
  if (freeAccess) return freeAccessResponse();

  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'invalid_origin' }, { status: 403 });
  const config = await getShopCheckoutConfiguration();
  if (!config) return Response.json({ error: 'shop_checkout_unavailable' }, { status: 503 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success || new Set(input.data.skus).size !== input.data.skus.length) {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  if (!input.data.skus.every(sku=>config.saleSkus.has(sku))) {
    return Response.json({ error: 'product_unavailable' }, { status: 409 });
  }
  if (input.data.expectedAmountMinor < config.minimumMinor) return Response.json({ error: 'minimum_not_met' }, { status: 409 });
  const service = createServiceClient();
  const { data, error } = await service.rpc('create_shop_cart_order', {
    p_skus: input.data.skus, p_idempotency_key: input.data.idempotencyKey, p_session: input.data.session,
  });
  const order = orderSchema.safeParse(data);
  if (error || !order.success) return Response.json({ error: 'order_creation_failed' }, { status: 409 });
  const { orderId, amountMinor, status } = order.data;
  if (status !== 'created') return Response.json({ orderId, amountMinor, status });
  if (amountMinor !== input.data.expectedAmountMinor || amountMinor < config.minimumMinor) {
    return Response.json({ error: 'price_mismatch' }, { status: 409 });
  }
  try {
    const existing=await service.from('gift_orders').select('provider_order_id').eq('id',orderId).maybeSingle();
    if(existing.error) throw Error('order_unavailable');
    const id=existing.data?.provider_order_id ??
      await createShopYapePayment(config.payment, orderId, input.data.token, input.data.email, amountMinor, 'CitaFuego Shop');
    if(!existing.data?.provider_order_id) {
      const {error:linkError}=await service.from('gift_orders').update({provider_order_id:id})
        .eq('id',orderId).eq('provider','yape').is('provider_order_id',null);
      if(linkError) throw Error('payment_link_failed');
    }
    const status = await reconcileShopYapePayment(config.payment, id, orderId);
    return Response.json({ orderId, status, amountMinor });
  } catch {
    return Response.json({ orderId, status:'processing' }, { status: 202 });
  }
}
