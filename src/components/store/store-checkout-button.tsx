'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

declare global {
  interface Window {
    MercadoPago?: new (publicKey: string) => {
      yape(input: { otp: string; phoneNumber: string }): { create(): Promise<{ id?: string }> };
    };
  }
}

function loadMercadoPagoSdk():Promise<void>{
  if(window.MercadoPago)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const existing=document.getElementById('mercado-pago-sdk') as HTMLScriptElement|null;
    if(existing){existing.addEventListener('load',()=>resolve(),{once:true});existing.addEventListener('error',()=>reject(new Error('sdk_unavailable')),{once:true});return}
    const script=document.createElement('script');script.id='mercado-pago-sdk';script.src='https://sdk.mercadopago.com/js/v2';script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error('sdk_unavailable'));document.head.appendChild(script);
  });
}

export function StoreCheckoutButton({productId,label,yapePriceLabel,mercadoPagoPublicKey}:{productId:string;label:string;yapePriceLabel?:string;mercadoPagoPublicKey:string}){
  const[busy,setBusy]=useState(false);const[msg,setMsg]=useState('');const[yapeOpen,setYapeOpen]=useState(false);const[phoneNumber,setPhoneNumber]=useState('');const[otp,setOtp]=useState('');const router=useRouter();
  async function buyOtherMethod(){setBusy(true);setMsg('');try{const r=await fetch('/api/store/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({productId})});const data=await r.json().catch(()=>({}));if(r.ok&&data.url){window.location.assign(String(data.url));return}setMsg(data.error==='SEGPAY_NOT_CONFIGURED'?'La pasarela todavía no está habilitada. No se hará ningún cargo.':'No pudimos abrir el pago seguro.')}catch{setMsg('No pudimos abrir el pago seguro.')}finally{setBusy(false)}}
  async function payWithYape(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMsg('');
    const phone=phoneNumber.replace(/\D/g,'');const code=otp.replace(/\D/g,'');
    if(!/^9\d{8}$/.test(phone)){setMsg('Ingresa un celular peruano de 9 dígitos asociado a Yape.');return}
    if(!/^\d{6}$/.test(code)){setMsg('Ingresa el código OTP de 6 dígitos generado en Yape.');return}
    if(!mercadoPagoPublicKey){setMsg('Yape todavía no está configurado.');return}
    setBusy(true);
    try{
      await loadMercadoPagoSdk();
      if(!window.MercadoPago)throw new Error('sdk_unavailable');
      const mp=new window.MercadoPago(mercadoPagoPublicKey);
      const token=await mp.yape({otp:code,phoneNumber:phone}).create();
      setOtp('');
      if(!token.id)throw new Error('token_unavailable');
      const response=await fetch('/api/store/yape/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({productId,yapeToken:token.id,phoneNumber:phone})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.paid){setMsg(data.error==='yape_price_unavailable'?'Yape todavía no está habilitado para este producto.':'El pago no fue aprobado. Verifica tus datos o genera un OTP nuevo.');return}
      setMsg('Pago aprobado y compra activada.');setPhoneNumber('');setOtp('');setYapeOpen(false);router.refresh();
    }catch{setOtp('');setMsg('No pudimos procesar el pago con Yape. Revisa el OTP e inténtalo de nuevo con un código nuevo.')}
    finally{setBusy(false)}
  }
  const yapeEnabled=Boolean(yapePriceLabel&&mercadoPagoPublicKey);
  return <div><button type="button" className="ctaButton fullWidth" disabled={busy} onClick={()=>void buyOtherMethod()}>{busy?'Preparando pago…':label}</button>{yapeEnabled?<div className="checkoutYape"><button type="button" className="ghostButton fullWidth" disabled={busy} onClick={()=>{setMsg('');setYapeOpen(open=>!open)}}>{yapeOpen?'Cerrar pago con Yape':\x60Pagar ${yapePriceLabel} con Yape\x60}</button>{yapeOpen?<form className="checkoutYapeForm" onSubmit={payWithYape}><p className="muted">Abre Yape para generar tu código OTP y vuelve aquí para confirmar el pago. El checkout permanece en CitaFuego.</p><label>Celular asociado a Yape<input inputMode="numeric" autoComplete="tel-national" maxLength={9} required value={phoneNumber} onChange={event=>setPhoneNumber(event.target.value.replace(/\D/g,'').slice(0,9))} placeholder="9XXXXXXXX"/></label><label>Código OTP de Yape<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={event=>setOtp(event.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6 dígitos"/></label><button type="submit" className="ctaButton fullWidth" disabled={busy}>{busy?'Procesando pago…':\x60Pagar ${yapePriceLabel}\x60}</button></form>:null}</div>:null}{msg?<p className="formError" role="status">{msg}</p>:null}</div>
}
