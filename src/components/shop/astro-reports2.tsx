'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { TAROT_DECK } from '@/lib/astro/tarot-data';
import { pickN } from '@/lib/tools/engine';

export function TarotReport(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [draw,setDraw]=useState<{name:string;up:string;rev:string;reversed:boolean}[]|null>(null);
  function doDraw(){
    const cards=pickN(TAROT_DECK,3).map(c=>({name:c.name,up:c.up,rev:c.rev,reversed:Math.random()<0.5}));
    setDraw(cards);
  }
  function dl(){
    setBusy(true);setNotice('');
    try{
      if(!draw){setNotice('Primero saca las cartas.');setBusy(false);return;}
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=20;
      doc.setFillColor(76,29,149);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Informe de tarot del amor',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=28;
      draw.forEach((c,i)=>{
        if(y>H-40){doc.addPage();y=28;}
        doc.setFillColor(243,232,255);doc.roundedRect(M,y-10,W-M*2,32,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(91,33,182);
        doc.text(`${i+1}. ${c.name}${c.reversed?' (invertida)':''}`,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
        doc.text(doc.splitTextToSize(c.reversed?c.rev:c.up,W-M*2-16).slice(0,2),M+8,y+12);
        y+=38;
      });
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Tirada de pasado, presente y consejo. Entretenimiento, no sustituye decisiones médicas, legales o financieras.',M,y);
      doc.save('informe-tarot-amor.pdf');setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <button className="ctaButton" onClick={doDraw}>Sacar 3 cartas</button>
    {draw?<div className="giftStickerRow">{draw.map((c,i)=><span key={i} className="giftParticipantChip">{c.name}</span>)}</div>:null}
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar informe PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}

export function BusinessCard(){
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
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tarjeta-presentacion.png';document.body.appendChild(a);a.click();a.remove();
      // vCard download
      const v=new Blob([vcf()],{type:'text/vcard'});const va=document.createElement('a');va.href=URL.createObjectURL(v);va.download='contacto.vcf';document.body.appendChild(va);va.click();va.remove();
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
