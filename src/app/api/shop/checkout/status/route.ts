import { reconcileShopPaypal } from '@/lib/paypal/shop';
import { z } from 'zod';
import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { reconcileShopYapePayment } from '@/lib/mercado-pago/yape-shop';
import { listShopEditions } from '@/lib/shop/ownership';
import { SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';

const inputSchema = z.object({ orderId: z.string().uuid(), session: z.string().uuid() });

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'invalid_origin' }, { status: 403 });
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'invalid_request' }, { status: 400 });
  let service: ReturnType<typeof createServiceClient>;
  try {
    service = createServiceClient();
  } catch {
    return Response.json({error:'order_unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
  const credentials = { p_order:input.data.orderId, p_session:input.data.session };
  const { data, error } = await service.rpc('shop_get_order_status', credentials);
  const headers = { 'Cache-Control': 'no-store' };
  if (error) return Response.json({ error:'order_unavailable' }, { status:503, headers });
  if (!data) return Response.json({ error:'order_not_found' }, { status:404, headers });
  async function orderResponse(value: {status?:string; entitlements?: string[]}) {
    const editions = value.status === 'captured'
      ? await listShopEditions(service, credentials.p_order, value.entitlements ?? []).catch(() => null)
      : [];
    if (!editions) return NextResponse.json({ error:'order_unavailable' }, { status:503, headers });
    const response = NextResponse.json({...value, editions},{headers});
    if (value.status === 'captured') {
      response.cookies.set(SHOP_BUYER_COOKIE,credentials.p_session,{
        path:'/shop', httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV==='production',
        maxAge:30 * 24 * 60 * 60,
      });
    }
    return response;
  }
  if ((data as {status?:string}).status === 'created' && (data.provider === 'yape' || !data.provider)) {
    const configuration = getYapeConfiguration();
    const {data:link}=await service.from('gift_orders').select('provider_order_id').eq('id',input.data.orderId).maybeSingle();
    if (configuration && link?.provider_order_id) {
      try {
        await reconcileShopYapePayment(configuration,link.provider_order_id,input.data.orderId);
        const refreshed = await service.rpc('shop_get_order_status',credentials);
        if (!refreshed.error && refreshed.data) return orderResponse(refreshed.data);
      } catch { /* Existing pending status remains valid until verified by Mercado Pago. */ }
    }
  }
  if(data.status==='created'&&data.provider==='paypal'&&Number.isSafeInteger(data.amountMinor)) {
    try {
      await reconcileShopPaypal(service,credentials.p_order,data.amountMinor,true);
      const refreshed=await service.rpc('shop_get_order_status',credentials);
      if(!refreshed.error&&refreshed.data) return orderResponse(refreshed.data);
    } catch { /* Wait for a verified provider response. */ }
  }
  return orderResponse(data);
}
