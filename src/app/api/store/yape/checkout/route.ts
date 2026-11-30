import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { loadPeruCatalog } from '@/lib/billing/catalog';

const schema=z.object({
  productId:z.string().min(1).max(100),
  yapeToken:z.string().min(8).max(256),
  phoneNumber:z.string().regex(/^9[0-9]{8}$/),
});

function amountInSoles(amountMinor:number){return(amountMinor/100).toFixed(2)}
async function markPurchaseFailed(purchaseId:string){
  const service=createServiceClient();
  await service.from('purchases').update({status:'failed',updated_at:new Date().toISOString()}).eq('id',purchaseId).eq('provider','mercadopago').eq('status','pending');
}

export async function POST(request:Request){
  const userId=await getAuthenticatedUserId();
  if(!userId)return NextResponse.json({error:'not_authenticated'},{status:401});
  const accessToken=process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if(!accessToken)return NextResponse.json({error:'yape_not_configured'},{status:503});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:'invalid_request'},{status:400});
  const offer=(await loadPeruCatalog('PEN')).find(item=>item.id===parsed.data.productId&&item.kind!=='subscription');
  if(!offer||!offer.price)return NextResponse.json({error:'yape_price_unavailable'},{status:404});
  const supabase=await createClient();
  const{data:{user},error:userError}=await supabase.auth.getUser();
  if(userError||!user?.email)return NextResponse.json({error:'payer_email_required'},{status:400});
  const{data:purchaseId,error:purchaseError}=await supabase.rpc('start_catalog_purchase',{p_product:offer.id,p_currency:'PEN',p_amount_minor:offer.price.amountMinor,p_provider:'mercadopago'});
  if(purchaseError||!purchaseId)return NextResponse.json({error:'purchase_start_failed'},{status:409});
  const amount=amountInSoles(offer.price.amountMinor);
  let order:Record<string,any>|null=null;
  try{
    const response=await fetch('https://api.mercadopago.com/v1/orders',{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${accessToken}`,'X-Idempotency-Key':String(purchaseId)},body:JSON.stringify({
      type:'online',
      external_reference:`store:${purchaseId}`,
      processing_mode:'automatic',
      total_amount:amount,
      payer:{email:user.email,entity_type:'individual',phone:{area_code:'51',number:parsed.data.phoneNumber}},
      transactions:{payments:[{amount,payment_method:{id:'yape',type:'debit_card',token:parsed.data.yapeToken}}]},
    }),cache:'no-store'});
    order=await response.json().catch(()=>null) as Record<string,any>|null;
    if(!response.ok){await markPurchaseFailed(String(purchaseId));return NextResponse.json({error:'payment_not_approved'},{status:402})}
  }catch{
    // Reusing the purchase UUID as the provider idempotency key makes a retry safe.
    return NextResponse.json({error:'payment_status_unavailable'},{status:503});
  }
  const payment=Array.isArray(order?.transactions?.payments)?order.transactions.payments[0]:null;
  const approved=order?.status==='processed'&&order?.status_detail==='accredited'&&payment?.status==='processed'&&payment?.status_detail==='accredited';
  if(!approved){await markPurchaseFailed(String(purchaseId));return NextResponse.json({error:'payment_not_approved'},{status:402})}
  const paymentReference=String(payment?.id??order?.id??'');
  if(!paymentReference)return NextResponse.json({error:'payment_reference_missing'},{status:502});
  const service=createServiceClient();
  let fulfillment=await service.rpc('fulfill_paid_catalog_purchase',{p_purchase:purchaseId,p_provider_payment:`mp:${paymentReference}`});
  if(fulfillment.error)fulfillment=await service.rpc('fulfill_paid_catalog_purchase',{p_purchase:purchaseId,p_provider_payment:`mp:${paymentReference}`});
  if(fulfillment.error)return NextResponse.json({error:'payment_fulfillment_pending'},{status:503});
  return NextResponse.json({paid:true,provider:'mercadopago',purchaseId});
}
