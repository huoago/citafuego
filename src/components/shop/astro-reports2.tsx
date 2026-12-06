'use client';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';
import { useState } from 'react';
import QRCode from 'qrcode';

export function BusinessCard(){
  const edition = usePurchasedEdition();
  const [name,setName]=useState(''); const [role,setRole]=useState(''); const [phone,setPhone]=useState('');
  const [email,setEmail]=useState(''); const [site,setSite]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function vcf(){
    return `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\n${role?`TITLE:${role}\n`:''}${phone?`TEL:${phone}\n`:''}${email?`EMAIL:${email}\n`:''}${site?`URL:${site}\n`:''}END:VCARD`;
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const W=1016,H=638;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1e3a8a');g.addColorStop(1,'#3b82f6');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#fff';ctx.textAlign='left';
      ctx.font='bold 60px system-ui';ctx.fillText(name||'Tu nombre',60,180);
      ctx.font='32px system-ui';ctx.fillText(role||'',60,230);
      ctx.font='26px system-ui';ctx.fillText(phone||'',60,300);ctx.fillText(email||'',60,340);ctx.fillText(site||'',60,380);
      const q=await QRCode.toDataURL(site||'https://citafuego.com',{margin:1,width:200});const qi=new Image();await new Promise<void>((res,rej)=>{qi.onload=()=>res();qi.onerror=()=>rej(new Error('q'));qi.src=q;});
      ctx.fillStyle='#fff';ctx.fillRect(W-260,60,200,200);ctx.drawImage(qi,W-250,70,180,180);
      stampEditionCanvas(c, edition);
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=editionFilename('tarjeta-presentacion.png', edition);document.body.appendChild(a);a.click();a.remove();
      // vCard download
      const v=new Blob([edition ? vcf().replace('END:VCARD', 'NOTE:' + edition + '\r\nEND:VCARD') : vcf()],{type:'text/vcard'});const va=document.createElement('a');va.href=URL.createObjectURL(v);va.download=editionFilename('contacto.vcf', edition);document.body.appendChild(va);va.click();va.remove();
      setNotice('Tarjeta PNG + vCard descargados.');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Nombre<input value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Cargo<input value={role} onChange={e=>setRole(e.target.value)}/></label>
    <div className="giftRow2"><label>Teléfono<input value={phone} onChange={e=>setPhone(e.target.value)}/></label><label>Email<input value={email} onChange={e=>setEmail(e.target.value)}/></label></div>
    <label>Sitio web<input value={site} onChange={e=>setSite(e.target.value)} placeholder="https://…"/></label>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar tarjeta (PNG + vCard)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus datos se procesan solo en tu navegador; no se suben a ningún servidor.</p>
  </div>;
}
