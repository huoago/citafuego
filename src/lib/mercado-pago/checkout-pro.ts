import { liveOfferApproved } from '@/lib/shop/release';
import 'server-only';
import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';

const gateway = 'https://api.mercadopago.com';
const reference = 'cf-shop-mp:';
const digits = /^\d{1,24}$/;
const id = z.union([z.number().int().safe().positive().transform(String), z.string().regex(digits)]);

export function getCheckoutProConfig(env = process.env) {
  const accessToken = env.CITAFUEGO_MP_PRO_ACCESS_TOKEN?.trim();
  const collectorId = env.CITAFUEGO_MP_PRO_COLLECTOR_ID?.trim();
  const webhookSecret = env.CITAFUEGO_MP_PRO_WEBHOOK_SECRET?.trim();
  const mode = env.CITAFUEGO_MP_PRO_ENV;
  if (!accessToken || !collectorId || !digits.test(collectorId) || !webhookSecret) return null;
  if (mode === 'live' && env.CITAFUEGO_MP_PRO_LIVE_APPROVED === 'true' && !accessToken.startsWith('TEST-')) {
    return { accessToken,collectorId,webhookSecret,live:true };
  }
  if (mode === 'sandbox' && env.VERCEL_ENV !== 'production' && accessToken.startsWith('TEST-')) {
    return { accessToken,collectorId,webhookSecret,live:false };
  }
  return null;
}
type Config = NonNullable<ReturnType<typeof getCheckoutProConfig>>;

export async function getCheckoutProOffer(skus:string[],amountMinor:number) {
  if (shopFreeAccess || skus.some(sku=>!isLaunchSku(sku))) return null;
  const config=getCheckoutProConfig();
  const minimum=Number(process.env.CITAFUEGO_MP_PRO_MINIMUM_PEN_MINOR);
  const allowed=new Set((process.env.CITAFUEGO_MP_PRO_SALE_SKUS ?? '').split(',').map(sku=>sku.trim()));
  if (!config || process.env.CITAFUEGO_MP_PRO_CHECKOUT_ENABLED!=='true' || !Number.isSafeInteger(minimum)
    || minimum<500 || amountMinor<minimum || !skus.length || skus.some(sku=>!allowed.has(sku)||!hasShopGenerator(sku)||isStudioMedia(sku))) return null;
  const prices=await getDigitalPrices();
  if(skus.some(sku=>!prices[sku]?.active||prices[sku].amountMinor<500)
    ||skus.reduce((sum,sku)=>sum+prices[sku].amountMinor,0)!==amountMinor) return null;
  if(config.live) {
    if (skus.some(sku => !liveOfferApproved('mercadopago', sku, prices[sku].amountMinor))) return null;
    const {data,error}=await (await createClient()).rpc('get_public_operator_profile');
    if(error||data?.published!==true) return null;
  }
  return config;
}

export function checkoutProRedirect(value:string,live:boolean) {
  const url=new URL(value);
  const host=live?'www.mercadopago.com.pe':'sandbox.mercadopago.com.pe';
  if(url.origin!=='https://'+host||url.username||url.password||!url.pathname.startsWith('/checkout/')) {
    throw Error('untrusted_checkout_redirect');
  }
  return url.href;
}

async function request(config:Config,path:string,init:RequestInit={}) {
  const r=await fetch(gateway+path,{...init,
    headers:{Authorization:'Bearer '+config.accessToken,'Content-Type':'application/json',...init.headers},
    cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
  });
  if(!r.ok) throw Error('mercadopago_request_failed');
  return r.json() as Promise<unknown>;
}

export async function createCheckoutProPreference(config:Config,orderId:string,amountMinor:number) {
  const base=config.live?'https://citafuego.com':process.env.CITAFUEGO_MP_PRO_SANDBOX_ORIGIN;
  if(!base) throw Error('sandbox_origin_missing');
  const origin=new URL(base);
  if(origin.protocol!=='https:'||origin.origin!==base) throw Error('invalid_checkout_origin');
  const url=origin.origin+'/shop/orders?orden='+orderId;
  const data=z.object({id:z.string().min(1),init_point:z.string().url(),sandbox_init_point:z.string().url().optional()}).parse(
    await request(config,'/checkout/preferences',{
      method:'POST',headers:{'X-Idempotency-Key':orderId},
      body:JSON.stringify({
        items:[{id:orderId,title:'CitaFuego · pedido digital',quantity:1,unit_price:amountMinor/100,currency_id:'PEN'}],
        external_reference:reference+orderId,
        binary_mode:true,
        back_urls:{success:url,failure:url,pending:url},
        auto_return:'approved',
        notification_url:origin.origin+'/api/shop/checkout/mercadopago/webhook?source_news=webhooks',
      }),
    }),
  );
  return {id:data.id,url:checkoutProRedirect(config.live?data.init_point:data.sandbox_init_point??'',config.live)};
}

export async function reconcileCheckoutPro(config:Config,paymentId:string) {
  if(!digits.test(paymentId)) throw Error('invalid_payment_id');
  const raw=await request(config,'/v1/payments/'+paymentId);
  const ref=z.object({external_reference:z.string().nullable().optional()}).parse(raw).external_reference;
  if(!ref?.startsWith(reference)) return;
  const orderId=z.string().uuid().parse(ref.slice(reference.length));
  const observed=z.object({
    id,collector_id:id,live_mode:z.boolean(),status:z.string(),currency_id:z.literal('PEN'),
    transaction_amount:z.number().positive(),transaction_amount_refunded:z.number().nonnegative().optional(),
  }).parse(raw);
  if(observed.id!==paymentId||observed.collector_id!==config.collectorId||observed.live_mode!==config.live) throw Error('payment_mismatch');
  const amount=Math.round(observed.transaction_amount*100);
  const refunded=Math.round((observed.transaction_amount_refunded??0)*100);
  const state=observed.status==='charged_back'||observed.status==='in_mediation'?'disputed'
    :observed.status==='refunded'||refunded>0?'refunded':observed.status==='approved'?'captured':null;
  if(!state) return;
  const {error}=await createServiceClient().rpc('record_shop_hosted_capture',{
    p_order:orderId,p_provider:'mercadopago',p_capture_id:paymentId,p_state:state,p_amount:amount,p_currency:'PEN',
  });
  if(error) throw Error('payment_reconciliation_failed');
}
