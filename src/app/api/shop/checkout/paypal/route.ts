import { shopFreeAccess as freeAccess, freeAccessResponse } from '@/lib/features/free-access';
import { openShopPaypalOrder,shopPaypalQuote,shopPaypalRedirect } from '@/lib/paypal/shop';
import { hostedInput,hostedReply,startHostedCheckout } from '@/lib/shop/hosted-checkout';

export async function POST(request:Request) {
  if (freeAccess) return freeAccessResponse();

  if(request.headers.get('origin')!==new URL(request.url).origin) return hostedReply({error:'invalid_origin'},403);
  const input=hostedInput.safeParse(await request.json().catch(()=>null));
  if(!input.success) return hostedReply({error:'invalid_request'},400);
  try {
    const amount=await shopPaypalQuote(input.data.skus);
    if(!amount||amount!==input.data.amountMinor) return hostedReply({error:'checkout_unavailable'},503);
    return await startHostedCheckout(input.data,'paypal','USD',openShopPaypalOrder,shopPaypalRedirect);
  } catch { return hostedReply({error:'checkout_unavailable'},503); }
}
