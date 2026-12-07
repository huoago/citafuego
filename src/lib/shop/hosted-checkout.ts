import 'server-only';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/service';

export const hostedInput=z.object({
  skus:z.array(z.string().regex(/^[A-Z0-9_]{3,64}$/)).min(1).max(50),
  session:z.string().uuid(),idempotencyKey:z.string().uuid(),
  amountMinor:z.number().int().positive().max(100000000),
}).refine(input=>new Set(input.skus).size===input.skus.length);

export const hostedReply=(value:object,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});

export async function startHostedCheckout(
  input:z.output<typeof hostedInput>,provider:'mercadopago'|'paypal',currency:'PEN'|'USD',
  create:(orderId:string,amountMinor:number)=>Promise<{id:string;url:string}>,
  trustedRedirect:(url:string)=>string,
) {
  const {skus,session,idempotencyKey,amountMinor}=input;
  const db=createServiceClient();
  const result=await db.rpc('create_shop_hosted_order',{p_skus:skus,p_session:session,p_idempotency_key:idempotencyKey,p_provider:provider});
  const order=z.object({orderId:z.string().uuid(),amountMinor:z.number().int(),currency:z.literal(currency),status:z.string()}).safeParse(result.data);
  if(result.error||!order.success||order.data.amountMinor!==amountMinor) return hostedReply({error:'order_changed'},409);
  const {orderId,status}=order.data;
  if(status!=='created') return hostedReply({orderId,status});
  const table=db.from('shop_hosted_sessions');
  const claim=await table.insert({order_id:orderId});
  if(claim.error?.code==='23505') {
    const existing=await table.select('checkout_url').eq('order_id',orderId).maybeSingle();
    if(existing.error) throw Error('checkout_unavailable');
    return existing.data?.checkout_url ? hostedReply({orderId,url:trustedRedirect(existing.data.checkout_url)})
      :hostedReply({orderId,status:'processing'},202);
  }
  if(claim.error) throw Error('checkout_unavailable');
  try {
    const preference=await create(orderId,amountMinor);
    const url=trustedRedirect(preference.url);
    const stored=await table.update({checkout_url:url,preference_id:preference.id}).eq('order_id',orderId);
    if(stored.error) throw Error('checkout_storage_failed');
    return hostedReply({orderId,url});
  } catch {
    await table.delete().eq('order_id',orderId).is('checkout_url',null);
    return hostedReply({error:'checkout_unavailable'},503);
  }
}
