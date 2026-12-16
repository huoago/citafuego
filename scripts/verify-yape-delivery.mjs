// Read-only, single-item Yape acceptance. No order, customer data or tokens are printed.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { PDFDocument } from 'pdf-lib';
import { getSupabaseUrl } from '../src/lib/supabase/public-config.ts';
import { isLaunchSku } from '../src/lib/shop/launch-catalog.ts';
import { editionNumber } from '../src/lib/shop/edition-number.ts';

let stage='configuration';
async function check(){
  const env=process.env;
  const key=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
  const token=env.MERCADO_PAGO_YAPE_ACCESS_TOKEN;
  const order=env.CF_VERIFY_ORDER;
  const file=env.CF_VERIFY_DOWNLOAD;
  const expected=Number(env.CF_VERIFY_AMOUNT_MINOR);
  const sku=env.CF_VERIFY_SKU;
  const merchant=env.MERCADO_PAGO_YAPE_COLLECTOR_ID;
  if(!key || !token || token.startsWith('TEST-') || env.MERCADO_PAGO_YAPE_ENV!=='live' ||
     !merchant || !file || !/^[0-9a-f-]{36}$/i.test(order||'') || !isLaunchSku(sku) ||
     !Number.isSafeInteger(expected) || expected<=0 || !sku.startsWith('ASTRO_')) return false;

  const db=createClient(getSupabaseUrl(),key,{auth:{persistSession:false,autoRefreshToken:false}});
  async function one(table,fields,column,value){
    const {data,error}=await db.from(table).select(fields).eq(column,value).single();
    if(error || !data) throw Error();
    return data;
  }
  stage='order';
  const bill=await one('gift_orders','product_id,provider,status,amount_minor,currency,provider_order_id','id',order);
  if(bill.status!=='captured'||bill.product_id!=='SHOP_CART'||bill.provider!=='yape'||
    bill.currency!=='PEN'||bill.amount_minor!==expected||!/^\d{1,24}$/.test(bill.provider_order_id)) return false;
  const item=await one('shop_order_items','sku,amount_minor','order_id',order);
  if(item.sku!==sku || item.amount_minor!==expected) return false;
  stage='provider';
  const res=await fetch('https://api.mercadopago.com/v1/payments/'+bill.provider_order_id,{
    headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000),redirect:'error',cache:'no-store'
  });
  if(!res.ok) return false;
  const payment=await res.json();
  if(payment.live_mode!==true||payment.status!=='approved'||payment.payment_method_id!=='yape'||
    String(payment.collector_id)!==merchant || payment.currency_id!=='PEN' ||
    payment.transaction_amount!==expected/100 || payment.transaction_amount_refunded!==0 ||
    String(payment.id)!==bill.provider_order_id || payment.external_reference!=='cf-shop-yape:'+order) return false;
  stage='accounting';
  const observation=await one('shop_payment_observations','environment,payment_id,gross_minor,payment_status,captured_at,refunded_minor,release_status','order_id',order);
  if(observation.environment!=='live'||observation.payment_id!==bill.provider_order_id||
    observation.gross_minor!==expected||observation.payment_status!=='approved'||
    !observation.captured_at||observation.refunded_minor!==0||observation.release_status!=='released') return false;

  stage='entitlement';
  const right=await one('shop_entitlements','id,status,sku','order_id',order);
  if(right.status!=='active'||right.sku!==sku) return false;
  stage='download';
  const report=await one('shop_issued_reports','pdf_sha256','entitlement_id',right.id);
  const bytes=await readFile(file);
  if(createHash('sha256').update(bytes).digest('hex')!==report.pdf_sha256) return false;
  const pdf=await PDFDocument.load(bytes);
  return pdf.getPageCount()>0 && pdf.getSubject()===editionNumber('S',right.id);
}

if(await check().catch(()=>false)){
  console.log('Live Yape settlement and submitted PDF matched. Buyer and refund review still required.');
} else {
  console.error('BLOCKED: '+stage+' not verified.');
  process.exitCode=1;
}
