'use client';

import { useCallback,useEffect,useRef,useState,type FormEvent } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { SiteText } from '@/components/site-language';
import { formatPEN } from '@/lib/shop/catalog';
import { useShopCartCtx } from '@/lib/shop/cart';
import { refreshShopReceipt,shopSession,waitingForPayment,type Receipt } from '@/lib/shop/order-client';
import { ShopOrderReceipt } from './shop-order-receipt';

type Provider=new (key:string,options:{locale:string})=>{yape:(input:{phoneNumber:string;otp:string})=>{create:()=>Promise<{id?:string}>}};
type Config={configured:boolean;publicKey:string|null;minimumMinor:number|null;saleSkus:string[]};
type Attempt={session:string;key:string;orderId?:string};
const labels = {
  closed:{es:'El pago de la tienda todavía no está disponible.',en:'Store payments are currently unavailable.',pt:'O pagamento está temporariamente indisponível.',zh:'商城正式付款暂未开放。'},
  unavailable:{es:'La selección contiene productos que todavía no se venden.',en:'Some selected items are not available for purchase.',pt:'Alguns produtos selecionados ainda não estão à venda.',zh:'所选商品中有暂未开放购买的商品。'},
  uncertain:{es:'Consulta Mis pedidos antes de intentar pagar otra vez.',en:'Check My orders before trying to pay again.',pt:'Consulte Meus pedidos antes de tentar pagar novamente.',zh:'请先到「我的订单」查付款结果，再重试。'},
  orders:{es:'Mis pedidos',en:'My orders',pt:'Meus pedidos',zh:'我的订单'},
};
function save(storageKey:string,attempt:Attempt) {
  try {localStorage.setItem(storageKey,JSON.stringify(attempt));} catch {}
}
function recover(storageKey:string):Attempt|null {
  try {
    const attempt=JSON.parse(localStorage.getItem(storageKey)??'null') as Attempt|null;
    if(attempt?.session && attempt.key) return attempt;
  } catch {}
  const session=shopSession(true);
  if(!session) return null;
  const attempt={session,key:crypto.randomUUID()};
  save(storageKey,attempt);
  return attempt;
}

export function ShopCheckoutButton({skus,amountMinor,fromCart=false,alternativeAvailable=false}: {skus:string[];amountMinor:number;fromCart?:boolean;alternativeAvailable?:boolean}) {
  const cart=useShopCartCtx();
  const [config,setConfig]=useState<Config|null>();
  const [loaded,setLoaded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [receipt,setReceipt]=useState<Receipt>();
  const [message,setMessage]=useState<keyof typeof labels>();
  const saved=useRef<Attempt|null>(null);
  const submitting=useRef(false);
  const removed=useRef<string|null>(null);
  const storageKey='cf-shop-yape-attempt:'+[...skus].sort().join('/');
  const minimum=config?.minimumMinor ?? 0;
  const orderId=receipt?.orderId;
  const pending=!!receipt && waitingForPayment(receipt.status);

  const check=useCallback(async (id:string,signal?:AbortSignal)=>{
    const session=saved.current?.session;
    if (!session) return;
    try {
      const status=await refreshShopReceipt(id,session,signal);
      if(!signal?.aborted) {setReceipt(status);setMessage(undefined);}
    } catch { if(!signal?.aborted) setMessage('uncertain'); }
  },[]);

  useEffect(()=>{
    const controller=new AbortController();
    saved.current=recover(storageKey);
    if(saved.current?.orderId) void check(saved.current.orderId,controller.signal);
    void fetch('/api/shop/checkout/config',{cache:'no-store',signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setConfig(data);})
      .catch(()=>{if(!controller.signal.aborted)setConfig(null);});
    return ()=>controller.abort();
  },[check,storageKey]);

  useEffect(()=>{
    if(!orderId || !pending) return;
    const controller=new AbortController();
    const interval=setInterval(()=>void check(orderId,controller.signal),10000);
    return ()=>{controller.abort();clearInterval(interval);};
  },[check,orderId,pending]);

  useEffect(()=>{
    if(fromCart && receipt?.status==='captured' && receipt.entitlements?.length && removed.current!==receipt.orderId && cart) {
      removed.current=receipt.orderId;
      cart.removePurchased(receipt.entitlements);
    }
  },[cart,fromCart,receipt]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(submitting.current || !config?.publicKey || receipt) return;
    const sdk=(window as Window&{MercadoPago?:Provider}).MercadoPago;
    const attempt=saved.current;
    if(!sdk || !attempt) {setMessage('unavailable');return;}
    const form=event.currentTarget;
    const fields=new FormData(form);
    submitting.current=true;setBusy(true);setMessage(undefined);
    try {
      const client=new sdk(config.publicKey,{locale:'es-PE'});
      const {id}=await client.yape({phoneNumber:String(fields.get('phone')),otp:String(fields.get('otp'))}).create();
      if(!id) {setMessage('uncertain');return;}
      const reply=await fetch('/api/shop/checkout/create-payment',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({skus,expectedAmountMinor:amountMinor,email:fields.get('email'),token:id,session:attempt.session,idempotencyKey:attempt.key})});
      const accepted=await reply.json() as Receipt;
      if(!reply.ok || !accepted.orderId) {setMessage(reply.status===409?'unavailable':'uncertain');return;}
      attempt.orderId=accepted.orderId;save(storageKey,attempt);
      setReceipt(accepted);
      await check(accepted.orderId);
    } catch {setMessage('uncertain');}
    finally {
      const otp=form.elements.namedItem('otp');
      if(otp instanceof HTMLInputElement) otp.value='';
      submitting.current=false;setBusy(false);
    }
  }

  function restart() {
    if(!saved.current || pending) return;
    saved.current={session:saved.current.session,key:crypto.randomUUID()};
    save(storageKey,saved.current);setReceipt(undefined);setMessage(undefined);
  }
  if(receipt) return <>
    <ShopOrderReceipt receipt={receipt}/>
    <div className="marketingActions">
      <Link className="ctaButton" href={'/shop/orders?orden='+receipt.orderId}><SiteText copy={labels.orders}/></Link>
      {pending && <button className="ghostButton" type="button" onClick={()=>void check(receipt.orderId)}>Consultar pago</button>}
      {!pending && <button className="ghostButton" type="button" onClick={restart}>{receipt.status==='captured'?'Volver a comprar':'Iniciar otra orden'}</button>}
    </div>
    {message && <p role="status"><SiteText copy={labels[message]}/></p>}
  </>;
  if(config===undefined) return <p role="status">Consultando métodos de pago…</p>;
  if(!config?.configured) return alternativeAvailable?null:<p role="status"><SiteText copy={labels.closed}/></p>;
  if(!skus.every(sku=>config.saleSkus.includes(sku))) return <p role="status"><SiteText copy={labels.unavailable}/></p>;
  if(amountMinor<minimum) return <p>Importe mínimo del pedido {formatPEN(minimum)}.</p>;
  return <section className="giftPanel">
    <Script src="https://sdk.mercadopago.com/js/v2" strategy="afterInteractive" onReady={()=>setLoaded(true)} onError={()=>setMessage('closed')}/>
    <form onSubmit={submit}>
      <fieldset disabled={!loaded||busy}>
        <label>Celular Yape<input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{9}" maxLength={9} required/></label>
        <label>Correo del pago<input name="email" type="email" maxLength={254} required/></label>
        <label>Código de aprobación<input name="otp" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required/></label>
        <button className="ctaButton">{busy?'Verificando…':'Pagar '+formatPEN(amountMinor)+' con Yape'}</button>
      </fieldset>
    </form>
    {message&&<p role="status"><SiteText copy={labels[message]}/></p>}
  </section>;
}
