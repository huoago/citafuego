'use client';
import { useState } from 'react';

export function WhatsAppLink(){
  const [phone,setPhone]=useState('');
  const [msg,setMsg]=useState('');
  const link = phone ? `https://wa.me/${phone.replace(/[^0-9]/g, '')}${msg ? `?text=${encodeURIComponent(msg)}` : ''}` : '';
  return <div className="giftPanel">
    <label>Número de teléfono (con código de país)<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="51999999999"/></label>
    <label>Mensaje prellenado (opcional)<textarea rows={2} value={msg} onChange={e=>setMsg(e.target.value)}/></label>
    {link?<div className="giftPanel">
      <div className="adminCode" style={{wordBreak:'break-all'}}>{link}</div>
      <button className="ctaButton" onClick={async()=>{try{await navigator.clipboard.writeText(link);}catch{}}}>Copiar enlace</button>
      <a className="ghostButton" href={link} target="_blank" rel="noopener noreferrer">Abrir en WhatsApp</a>
    </div>:null}
    <p className="giftHint">Genera un enlace wa.me. El número debe incluir el código de país sin signos ni ceros extra.</p>
  </div>;
}
