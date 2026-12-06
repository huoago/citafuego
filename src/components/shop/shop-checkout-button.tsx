'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { formatPEN, SHOP_PRODUCTS } from '@/lib/shop/catalog';

type Provider = new (publicKey:string, options:{locale:string}) => {
  yape: (input:{phoneNumber:string;otp:string}) => {create:()=>Promise<{id?:string}>};
};
type Config = { configured:boolean; publicKey:string|null; minimumMinor:number|null; saleSkus:string[] };
type Receipt = { orderId:string; status:string; entitlements?:string[]; editions?: { sku:string; number:string }[] };
type SavedAttempt = { session:string; key:string; orderId?:string };

const sessionKey = 'cf-shop-yape-session-v1';
function recover(storageKey:string):SavedAttempt {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as SavedAttempt|null;
    if (saved?.session && saved?.key) return saved;
    const session = localStorage.getItem(sessionKey) ?? crypto.randomUUID();
    localStorage.setItem(sessionKey,session);
    const attempt={session,key:crypto.randomUUID()};
    localStorage.setItem(storageKey,JSON.stringify(attempt));
    return attempt;
  } catch {
    return {session:crypto.randomUUID(),key:crypto.randomUUID()};
  }
}

export function ShopCheckoutButton({ skus, amountMinor }: { skus:string[]; amountMinor:number }) {
  const [config,setConfig]=useState<Config|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [receipt,setReceipt]=useState<Receipt|null>(null);
  const [message,setMessage]=useState('');
  const submitting=useRef(false);
  const saved=useRef<SavedAttempt|null>(null);
  const storageKey='cf-shop-yape-attempt:'+[...skus].sort().join('/');
  const minimum = config?.minimumMinor ?? 0;

  useEffect(()=>{
    let current=true;
    const recovered=recover(storageKey);
    saved.current=recovered;
    if(recovered.orderId){
      void fetch('/api/shop/checkout/status',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({orderId:recovered.orderId,session:recovered.session}),
      }).then(r=>r.ok?r.json():null).then(data=>{
        if(current&&data)setReceipt({orderId:recovered.orderId!,status:data.status,entitlements:data.entitlements,editions:data.editions});
      }).catch(()=>{});
    }
    void fetch('/api/shop/checkout/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
      if(current)setConfig(data);
    }).catch(()=>{});
    return ()=>{current=false;};
  },[storageKey]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(submitting.current||!config?.publicKey||!saved.current)return;
    const sdk=(window as Window&{MercadoPago?:Provider}).MercadoPago;
    if(!sdk)return;
    const form=event.currentTarget;
    const fields=new FormData(form);
    const attempt=saved.current;
    submitting.current=true;
    setBusy(true);
    setMessage('');
    try{
      const mp=new sdk(config.publicKey,{locale:'es-PE'});
      const {id}=await mp.yape({phoneNumber:String(fields.get('phone')),otp:String(fields.get('otp'))}).create();
      if(!id){setMessage('No se pudo validar el código de Yape.');return;}
      const r=await fetch('/api/shop/checkout/create-payment',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({skus,expectedAmountMinor:amountMinor,email:fields.get('email'),token:id,session:attempt.session,idempotencyKey:attempt.key}),
      });
      const accepted=await r.json() as Receipt;
      if(!r.ok||!accepted.orderId){setMessage('No pudimos iniciar la orden. Revisa la selección y el monto.');return;}
      attempt.orderId=accepted.orderId;
      try{localStorage.setItem(storageKey,JSON.stringify(attempt));}catch{}
      setReceipt(accepted);
      if(accepted.status==='captured'){
        const checked=await fetch('/api/shop/checkout/status',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({orderId:accepted.orderId,session:attempt.session}),
        });
        if(checked.ok){
          const current=await checked.json() as Omit<Receipt, 'orderId'>;
          setReceipt({...current,orderId:accepted.orderId});
        }
      }
    }catch{
      setMessage('No se pudo confirmar el intento. Consulta el estado en Yape antes de volver a pagar.');
    }finally{
      const otp=form.elements.namedItem('otp');
      if(otp instanceof HTMLInputElement)otp.value='';
      submitting.current=false;
      setBusy(false);
    }
  }

  async function status() {
    if(!saved.current||!receipt?.orderId||submitting.current)return;
    submitting.current=true;setBusy(true);setMessage('');
    try{
      const r=await fetch('/api/shop/checkout/status',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({orderId:receipt.orderId,session:saved.current.session}),
      });
      if(!r.ok)throw Error('status unavailable');
      const current=await r.json() as Omit<Receipt, 'orderId'>;
      setReceipt({...current,orderId:receipt.orderId});
    }catch{setMessage('No se pudo consultar esta orden.');}
    finally{submitting.current=false;setBusy(false);}
  }

  function restart() {
    if(!saved.current)return;
    saved.current={session:saved.current.session,key:crypto.randomUUID()};
    try{localStorage.setItem(storageKey,JSON.stringify(saved.current));}catch{}
    setReceipt(null);
  }

  if(receipt){
    const terminal=['failed','refunded','disputed'].includes(receipt.status);
    return <section className="giftPanel">
      <h3>Orden {receipt.orderId}</h3>
      <p>{receipt.status==='captured'?'Pago confirmado.':terminal?'Pago rechazado o revertido.':'Pago pendiente de verificación.'}</p>
      <ul>{receipt.entitlements?.map(sku=>{
        const product=SHOP_PRODUCTS.find(candidate=>candidate.sku===sku);
        const edition = receipt.editions?.find((line) => line.sku === sku);
        return product&&<li key={sku}>
          <Link prefetch={false} href={'/shop/'+product.slug+'/descarga?orden='+receipt.orderId}>{product.name}</Link>
          {edition && <> · <code>{edition.number}</code></>}
        </li>;
      })}</ul>
      <button type="button" className="ghostButton" onClick={status} disabled={busy}>Consultar orden</button>
      {(terminal || receipt.status === 'captured') && <button type="button" className="ghostButton" onClick={restart}>Iniciar otra orden</button>}
      {message&&<p role="status">{message}</p>}
    </section>;
  }
  if(!config?.configured)return <p role="status">El pago de la tienda todavía no está disponible.</p>;
  if(!skus.every(sku=>config.saleSkus.includes(sku)))return <p role="status">Hay productos de esta selección que todavía no se pueden comprar.</p>;
  if(amountMinor<minimum)return <p>Importe mínimo del pedido {formatPEN(minimum)}.</p>;
  return <section className="giftPanel">
    <Script src="https://sdk.mercadopago.com/js/v2" strategy="afterInteractive" onReady={()=>setLoaded(true)} onError={()=>setMessage('No se pudo cargar Yape.')}/>
    <form onSubmit={submit}>
      <fieldset disabled={!loaded||busy}>
        <label>Celular Yape<input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{9}" maxLength={9} required/></label>
        <label>Correo del pago<input name="email" type="email" maxLength={254} required/></label>
        <label>Código de aprobación<input name="otp" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required/></label>
        <button className="ctaButton">{busy?'Verificando…':'Pagar '+formatPEN(amountMinor)+' con Yape'}</button>
      </fieldset>
    </form>
    {message&&<p role="status">{message}</p>}
  </section>;
}
