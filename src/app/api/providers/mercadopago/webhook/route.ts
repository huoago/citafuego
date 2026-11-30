import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic='force-dynamic';

function verifySignature(signature:string|null,requestId:string|null,dataId:string|null,secret:string){
  if(!signature||!requestId||!dataId)return false;
  const parts=Object.fromEntries(signature.split(',').map(part=>{const i=part.indexOf('=');return i<0?['','']:[part.slice(0,i).trim().toLowerCase(),part.slice(i+1).trim()]}));
  const ts=parts.ts,hash=parts.v1;
  if(!ts||!/^\\d+$/.test(ts)||!hash||!/^[a-f0-9]{64}$/i.test(hash))return false;
  const manifest=`id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected=createHmac('sha256',secret).update(manifest).digest();
  const received=Buffer.from(hash,'hex');
  return received.length===expected.length&&timingSafeEqual(received,expected);
}

export async function POST(request:Request){
  const secret=process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  const accessToken=process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if(!secret||!accessToken)return NextResponse.json({error:'webhook_not_configured'},{status:503});
  const url=new URL(request.url);
  const dataId=url.searchParams.get('data.id');
  if(url.searchParams.get('type')!=='order'||!dataId)return NextResponse.json({ok:true});
  if(!verifySignature(request.headers.get('x-signature'),request.headers.get('x-request-id'),dataId,secret))
    return NextResponse.json({error:'invalid_signature'},{status:401});

  const response=await fetch(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(dataId)}`,{
    headers:{authorization:`Bearer ${accessToken}`},cache:'no-store',
  });
  if(!response.ok)return NextResponse.json({error:'order_lookup_failed'},{status:502});
  const order=await response.json().catch(()=>null) as Record<string,any>|null;
  const reference=String(order?.external_reference??'');
  if(!reference.startsWith('store:'))return NextResponse.json({ok:true});
  const purchaseId=reference.slice('store:'.length);
  const db=createServiceClient();
  const{data:purchase,error:purchaseError}=await db.from('purchases').select('id,status,amount_minor,currency').eq('id',purchaseId).eq('provider','mercadopago').maybeSingle();
  if(purchaseError)return NextResponse.json({error:'purchase_lookup_failed'},{status:500});
  if(!purchase)return NextResponse.json({ok:true});
  const payments=Array.isArray(order?.transactions?.payments)?order.transactions.payments:[];
  const payment=payments[0];
  const expectedAmount=(Number(purchase.amount_minor)/100).toFixed(2);
  const credited=order?.status==='processed'&&order?.status_detail==='accredited'
    &&order?.currency_id==='PEN'&&Number(order?.total_amount).toFixed(2)===expectedAmount
    &&payment?.status==='processed'&&payment?.status_detail==='accredited';
  if(credited){
    const paymentId=String(payment?.id??order?.id??'');
    if(!paymentId)return NextResponse.json({error:'payment_reference_missing'},{status:502});
    const{error}=await db.rpc('fulfill_paid_catalog_purchase',{p_purchase:purchaseId,p_provider_payment:`mp:${paymentId}`});
    if(error)return NextResponse.json({error:'fulfillment_pending'},{status:503});
  }else if(['canceled','failed'].includes(String(order?.status))&&purchase.status==='pending'){
    const{error}=await db.from('purchases').update({status:'failed',updated_at:new Date().toISOString()}).eq('id',purchaseId).eq('provider','mercadopago').eq('status','pending');
    if(error)return NextResponse.json({error:'purchase_update_failed'},{status:500});
  }
  return NextResponse.json({ok:true});
}
