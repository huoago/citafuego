'use client';

import { useRouter } from 'next/navigation';
import { useRef,useState } from 'react';
import { formatPEN } from '@/lib/shop/catalog';
import { shopSession } from '@/lib/shop/order-client';
import { SiteText } from '@/components/site-language';

export function HostedCheckout({skus,amountMinor,provider}: {skus:string[];amountMinor:number;provider:'mercadopago'|'paypal'}) {
  const router=useRouter();
  const label=provider==='paypal'?'PayPal':'Mercado Pago';
  const amount=provider==='paypal'?'USD '+(amountMinor/100).toFixed(2):formatPEN(amountMinor);
  const submitting=useRef(false);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function openCheckout() {
    if(submitting.current) return;
    submitting.current=true;
    setBusy(true);
    setFailed(false);
    try {
      const session=shopSession(true);
      if(!session) throw Error('session_unavailable');
      const key='cf-shop:'+provider+':'+amountMinor+':'+[...skus].sort().join('/');
      const idempotencyKey=localStorage.getItem(key)??crypto.randomUUID();
      localStorage.setItem(key,idempotencyKey);
      const reply=await fetch('/api/shop/checkout/'+provider,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({skus,amountMinor,session,idempotencyKey})});
      const result=await reply.json() as {orderId?:string;url?:string;status?:string};
      if(!reply.ok||!result.orderId) throw Error('checkout_unavailable');
      if(result.url) window.location.assign(result.url);
      else if(result.status==='processing') throw Error('checkout_in_progress');
      else {localStorage.removeItem(key);router.push('/shop/orders?orden='+result.orderId);}
    } catch {
      setFailed(true);
      submitting.current=false;
      setBusy(false);
    }
  }
  return <div className="marketingActions">
    <button type="button" className="ctaButton" disabled={busy} onClick={()=>void openCheckout()}>
      <SiteText copy={busy?{es:'Abriendo…',en:'Opening…',pt:'Abrindo…',zh:'正在打开…'}:
        {es:'Pagar con '+label,en:'Pay with '+label,pt:'Pagar com '+label,zh:'用 '+label+' 付款'}}/> · {amount}
    </button>
    {failed&&<p role="alert"><SiteText copy={{
      es:'No se pudo abrir el pago. Consulta tus pedidos antes de reintentar.',
      en:'Checkout could not open. Check your orders before retrying.',
      pt:'Não foi possível abrir o pagamento. Consulte seus pedidos antes de tentar novamente.',
      zh:'暂时无法打开付款页面。请先到「我的订单」核对支付状态。'}}/></p>}
  </div>;
}
