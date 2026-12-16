import { liveOfferApproved } from '@/lib/shop/release';
import 'server-only';
import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { capturePaypalOrder,createPaypalShopOrder,extractCapture,getPaypalOrder } from './client';
import { getPaypalConfiguration } from './config';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';

export const paypalOrderId=/^[A-Z0-9]{10,32}$/;

export function shopPaypalConfig() {
  const config=getPaypalConfiguration();
  const webhookId=process.env.CITAFUEGO_PAYPAL_SHOP_WEBHOOK_ID?.trim();
  if(!config?.merchantId||!webhookId) return null;
  if(config.environment!=='live'&&(process.env.PAYPAL_ENV!=='sandbox'||process.env.VERCEL_ENV==='production')) return null;
  return {...config,webhookId};
}

export async function shopPaypalQuote(skus:string[]) {
  if (shopFreeAccess || !skus.length || skus.some(sku=>!isLaunchSku(sku))) return null;
  const config=shopPaypalConfig();
  const minimum=Number(process.env.CITAFUEGO_PAYPAL_SHOP_MINIMUM_USD_MINOR);
  if(process.env.CITAFUEGO_PAYPAL_SHOP_ENABLED!=='true'||!config||!Number.isSafeInteger(minimum)||minimum<=0) return null;
  const allow=new Set((process.env.CITAFUEGO_PAYPAL_SHOP_SALE_SKUS??'').split(',').map(x=>x.trim()));
  if(skus.some(sku=>!allow.has(sku)||!hasShopGenerator(sku)||isStudioMedia(sku))) return null;
  if(config.environment==='live') {
    const {data,error}=await (await createClient()).rpc('get_public_operator_profile');
    if(error||data?.published!==true) return null;
  }
  const {data,error}=await createServiceClient().rpc('get_shop_paypal_quote',{p_skus:skus});
  if(error || !Number.isSafeInteger(data) || data < minimum) return null;
  if (config.environment === 'live') {
    const amounts = await Promise.all(skus.map(async sku => {
      const item = await createServiceClient().rpc('get_shop_paypal_quote',{p_skus:[sku]});
      return !item.error && liveOfferApproved('paypal', sku, item.data) ? Number(item.data) : 0;
    }));
    if (amounts.includes(0) || amounts.reduce((sum, n) => sum + n, 0) !== data) return null;
  }
  return Number(data);
}

export function shopPaypalRedirect(raw:string) {
  const url=new URL(raw);
  const expected=shopPaypalConfig()?.environment==='live'?'www.paypal.com':'www.sandbox.paypal.com';
  if(url.origin!=='https://'+expected||url.username||url.password||url.pathname!=='/checkoutnow') throw Error('invalid_approval_url');
  return url.href;
}

export async function openShopPaypalOrder(id:string,amount:number) {
  const configured=shopPaypalConfig();
  if(!configured) throw Error('paypal_unavailable');
  const base=configured.environment==='live'?'https://citafuego.com':process.env.CITAFUEGO_PAYPAL_SHOP_SANDBOX_ORIGIN;
  if(!base||new URL(base).origin!==base||!base.startsWith('https://')) throw Error('invalid_checkout_origin');
  return createPaypalShopOrder(id,amount,base+'/shop/orders?orden='+id);
}

type DB=ReturnType<typeof createServiceClient>;
export async function reconcileShopPaypal(db:DB,internalId:string,amountMinor:number,allowCapture=false) {
  const config=shopPaypalConfig();
  if(!config) return;
  const request=await db.from('shop_hosted_sessions').select('preference_id').eq('order_id',internalId).maybeSingle();
  const id=request.data?.preference_id;
  if(request.error) throw Error('order_unavailable');
  if(!id||!paypalOrderId.test(id)) return;
  let order=await getPaypalOrder(id);
  const unit=order.purchase_units?.[0];
  const amount=unit?.amount as {value?:string;currency_code?:string}|undefined;
  const payee=unit?.payee as {merchant_id?:string}|undefined;
  if(order.id!==id||order.purchase_units?.length!==1||unit?.reference_id!==internalId||
    amount?.value!==(amountMinor/100).toFixed(2)||amount.currency_code!=='USD'||payee?.merchant_id!==config.merchantId) throw Error('paypal_order_mismatch');
  if(allowCapture&&order.status==='APPROVED') order=await capturePaypalOrder(id);
  const capture=extractCapture(order);
  if(!capture) return;
  if(capture.orderId!==id||capture.amountMinor!==amountMinor||capture.currency!=='USD'||
    capture.payeeMerchantId!==config.merchantId||!paypalOrderId.test(capture.id)) throw Error('paypal_capture_mismatch');
  const state=capture.status==='COMPLETED'?'captured'
    :['REFUNDED','PARTIALLY_REFUNDED'].includes(capture.status)?'refunded':null;
  if(!state) return;
  const {error}=await db.rpc('record_shop_hosted_capture',{
    p_order:internalId,p_provider:'paypal',p_capture_id:capture.id,p_state:state,p_amount:amountMinor,p_currency:'USD',
  });
  if(error) throw Error('paypal_reconciliation_failed');
}
