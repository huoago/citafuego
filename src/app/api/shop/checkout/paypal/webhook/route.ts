import { z } from 'zod';
import { verifyPaypalWebhook } from '@/lib/paypal/client';
import { paypalOrderId,reconcileShopPaypal,shopPaypalConfig } from '@/lib/paypal/shop';
import { createServiceClient } from '@/lib/supabase/service';

const eventSchema=z.object({
  event_type:z.string(),
  resource:z.object({
    id:z.string().optional(),
    supplementary_data:z.object({related_ids:z.object({order_id:z.string().optional(),capture_id:z.string().optional()}).optional()}).optional(),
    disputed_transactions:z.array(z.object({seller_transaction_id:z.string()})).optional(),
  }),
});

export async function POST(request:Request) {
  const config=shopPaypalConfig();
  if(!config) return Response.json({error:'not_configured'},{status:503});
  const raw=await request.text();
  if(raw.length>64000) return Response.json({error:'invalid_event'},{status:400});
  try {
    const result=await verifyPaypalWebhook({headers:request.headers,rawBody:raw,webhookId:config.webhookId});
    if(!result.verified) return Response.json({error:'invalid_signature'},{status:401});
    const parsed=eventSchema.safeParse(result.event);
    if(!parsed.success) return Response.json({error:'invalid_event'},{status:400});
    const {event_type:type,resource}=parsed.data;
    const related=resource.supplementary_data?.related_ids;
    const db=createServiceClient();
    const reversal=type==='PAYMENT.CAPTURE.REFUNDED'?'refunded':type==='PAYMENT.CAPTURE.REVERSED'||type==='CUSTOMER.DISPUTE.CREATED'?'disputed':null;
    if(reversal) {
      const captureId=type==='CUSTOMER.DISPUTE.CREATED'?resource.disputed_transactions?.[0]?.seller_transaction_id
        :type==='PAYMENT.CAPTURE.REVERSED'?resource.id:related?.capture_id;
      if(captureId&&paypalOrderId.test(captureId)) {
        const owned=await db.from('gift_orders').select('id,amount_minor,currency').eq('provider','paypal')
          .eq('product_id','SHOP_CART').eq('provider_capture_id',captureId).maybeSingle();
        if(owned.error) throw Error('order_unavailable');
        if(owned.data) {
          const recorded=await db.rpc('record_shop_hosted_capture',{
            p_order:owned.data.id,p_provider:'paypal',p_capture_id:captureId,p_state:reversal,
            p_amount:owned.data.amount_minor,p_currency:owned.data.currency,
          });
          if(recorded.error) throw Error('reversal_failed');
          return Response.json({ok:true});
        }
      }
    }
    if(type==='CHECKOUT.ORDER.APPROVED'||type==='PAYMENT.CAPTURE.COMPLETED'||reversal) {
      const id=type==='CHECKOUT.ORDER.APPROVED'?resource.id:related?.order_id;
      if(id&&paypalOrderId.test(id)) {
        const hosted=await db.from('shop_hosted_sessions').select('order_id').eq('preference_id',id).maybeSingle();
        if(hosted.error) throw Error('order_unavailable');
        if(hosted.data) {
          const order=await db.from('gift_orders').select('id,amount_minor').eq('id',hosted.data.order_id)
            .eq('provider','paypal').eq('product_id','SHOP_CART').maybeSingle();
          if(order.error) throw Error('order_unavailable');
          if(order.data) await reconcileShopPaypal(db,order.data.id,order.data.amount_minor,type==='CHECKOUT.ORDER.APPROVED');
        }
      }
    }
    return Response.json({ok:true});
  } catch { return Response.json({error:'reconciliation_failed'},{status:503}); }
}
