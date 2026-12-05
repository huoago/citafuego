import 'server-only';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { verifiedYapeObservation } from '@/lib/mercado-pago/payment-observation';
import { createServiceClient } from '@/lib/supabase/service';

export async function readYapeAccounting(orderId:string) {
  const config=getYapeConfiguration();
  if (!config || !config.live) return 'unavailable';
  const service=createServiceClient();
  const {data:order,error}=await service.from('gift_orders').select('id,product_id,provider,provider_order_id,amount_minor,currency')
    .eq('id',orderId).eq('provider','yape').maybeSingle();
  if (error) throw Error('order_unavailable');
  if (!order || order.currency!=='PEN' || !/^\d{1,24}$/.test(order.provider_order_id??'')) return 'unavailable';
  const response=await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(order.provider_order_id)}`,{
    headers:{Authorization:`Bearer ${config.accessToken}`},cache:'no-store',signal:AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error('provider_unavailable');
  const prefixes=order.product_id==='SHOP_CART' ? ['cf-shop-yape:'] : ['cf-gift-yape:','cf-shop-yape:'];
  await storeYapeAccounting(service,order.id,await response.json(),{id:order.provider_order_id,collectorId:config.collectorId,
    live:config.live,references:prefixes.map(prefix=>prefix+order.id),amountMinor:order.amount_minor});
  return 'verified';
}

export async function storeYapeAccounting(service:ReturnType<typeof createServiceClient>,orderId:string,raw:unknown,
  expected:Parameters<typeof verifiedYapeObservation>[1]) {
  const observation=verifiedYapeObservation(raw,expected);
  const {error}=await service.rpc('record_yape_payment_observation',{p_order:orderId,...observation});
  if (error) throw Error('accounting_unavailable');
}
