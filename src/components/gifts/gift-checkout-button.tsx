'use client';
import {useEffect,useRef,useState} from 'react';
import Script from 'next/script';

// Yape checkout button using Mercado Pago Web Tokenize Checkout.
// Loads the MP SDK with the public key from /api/gifts/payments/yape/config,
// then, on click, captures the Yape device token and submits it to the
// create-payment route, which creates the order and the MP payment.

declare global { interface Window { MercadoPago?: unknown } }

type Product={sku:string;name:string;amountMinor:number;amountLabel:string;enabled:boolean};
type Config={configured:boolean;environment:'live'|'test'|null;publicKey:string|null;products:Product[]};

const SDK='https://sdk.mercadopago.com/js/v2';

export function GiftCheckoutButton({sku,projectId,creatorToken,session}:{sku:string;projectId:string;creatorToken:string;session?:string}){
  const [config,setConfig]=useState<Config|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [email,setEmail]=useState('');
  const containerRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    fetch('/api/gifts/payments/yape/config').then(r=>r.json()).then(setConfig).catch(()=>setConfig({configured:false,environment:null,publicKey:null,products:[]}));
  },[]);

  const product=config?.products.find(p=>p.sku===sku);
  if(!config)return null;
  if(!config.configured||!product?.enabled)return <p className="giftHint">Pago con Yape no disponible en este momento.</p>;

  const { amountMinor } = product;

  function buy(){
    if(!email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){setError('Escribe un correo para el comprobante.');return;}
    setBusy(true);setError('');
    const mp=window.MercadoPago as { checkout?: (opts:unknown)=>void }|undefined;
    if(!mp?.checkout){setError('Mercado Pago SDK no cargó. Recarga la página.');setBusy(false);return;}
    // Web Tokenize Checkout: opens the Yape QR and returns a device token.
    mp.checkout({
      paymentMethods: { yape: 'yape' } as never,
      autoOpen: true,
      render: { container: '.gift-cho-container', label: 'Pagar' } as never,
      callbacks: {
        onReady: () => setBusy(false),
        onError: () => { setError('No se pudo iniciar el pago con Yape.'); setBusy(false); },
        onToken: async (token:string) => {
          try {
            const res=await fetch('/api/gifts/payments/yape/create-payment',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sku,expectedAmountMinor:amountMinor,projectId,creatorToken,session:session??'anon',token,email,idempotencyKey:crypto.randomUUID()})});
            const j=await res.json().catch(()=>null);
            if(res.ok) setError('Pago enviado. Confirma en tu app Yape.');
            else if(j?.error==='price_mismatch') setError('El precio cambió. Recarga la página para revisar el importe.');
            else if(j?.error==='yape_provider_unavailable') setError('No se pudo procesar el pago. Intenta de nuevo.');
            else setError('Pago no procesado: '+(j?.error??'error'));
          }catch{setError('Error de red al procesar el pago.');}
          finally{setBusy(false);}
        },
      } as never,
    });
  }

  return <div className="giftCheckout">
    {config.publicKey?<Script src={SDK} data-js-id="mp-sdk" onLoad={()=>{}} strategy="afterInteractive"/>:null}
    <div ref={containerRef} className="gift-cho-container" />
    <label>Correo (comprobante)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com"/></label>
    <button className="ctaButton" disabled={busy} onClick={buy}>{busy?'Abriendo Yape…':`Comprar ${product.name} · ${product.amountLabel} (Yape)`}</button>
    {error?<p className="giftHint">{error}</p>:null}
  </div>;
}
