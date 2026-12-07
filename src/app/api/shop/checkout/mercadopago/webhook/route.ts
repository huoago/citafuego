import { getCheckoutProConfig,reconcileCheckoutPro } from '@/lib/mercado-pago/checkout-pro';
import { verifyYapeNotification } from '@/lib/mercado-pago/yape';

export async function POST(request:Request) {
  const config=getCheckoutProConfig();
  if(!config) return Response.json({error:'not_configured'},{status:503});
  const query=new URL(request.url).searchParams;
  const paymentId=query.get('data.id')??'';
  if(!/^\d{1,24}$/.test(paymentId)||!verifyYapeNotification(request,paymentId,config.webhookSecret)) {
    return Response.json({error:'invalid_signature'},{status:401});
  }
  if(query.get('type')&&query.get('type')!=='payment') return Response.json({ok:true});
  try {
    await reconcileCheckoutPro(config,paymentId);
    return Response.json({ok:true});
  } catch {
    return Response.json({error:'reconciliation_failed'},{status:503});
  }
}
