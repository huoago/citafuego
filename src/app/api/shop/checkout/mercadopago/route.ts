import { shopFreeAccess as freeAccess, freeAccessResponse } from '@/lib/features/free-access';
import { checkoutProRedirect,createCheckoutProPreference,getCheckoutProOffer } from '@/lib/mercado-pago/checkout-pro';
import { hostedInput,hostedReply,startHostedCheckout } from '@/lib/shop/hosted-checkout';

export async function POST(request:Request) {
  if (freeAccess) return freeAccessResponse();

  if(request.headers.get('origin')!==new URL(request.url).origin) return hostedReply({error:'invalid_origin'},403);
  const input=hostedInput.safeParse(await request.json().catch(()=>null));
  if(!input.success) return hostedReply({error:'invalid_request'},400);
  try {
    const config=await getCheckoutProOffer(input.data.skus,input.data.amountMinor);
    if(!config) return hostedReply({error:'checkout_unavailable'},503);
    return await startHostedCheckout(input.data,'mercadopago','PEN',
      (id,amount)=>createCheckoutProPreference(config,id,amount),url=>checkoutProRedirect(url,config.live));
  } catch { return hostedReply({error:'checkout_unavailable'},503); }
}
