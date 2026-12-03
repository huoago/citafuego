'use client';
import { useRef, useState } from 'react';
import QRCode from 'qrcode';

const TPL: { id: string; name: string; bg1: string; bg2: string; accent: string; emoji: string }[] = [
  { id: 'pastel', name: 'Pastel de cumpleaños', bg1: '#fb7185', bg2: '#e11d48', accent: '#fef9c3', emoji: '🎂' },
  { id: 'globos', name: 'Globos', bg1: '#60a5fa', bg2: '#2563eb', accent: '#fef9c3', emoji: '🎈' },
  { id: 'confeti', name: 'Confeti', bg1: '#a78bfa', bg2: '#7c3aed', accent: '#fde68a', emoji: '🎉' },
  { id: 'fiesta', name: 'Fiesta', bg1: '#fbbf24', bg2: '#ea580c', accent: '#7f1d1d', emoji: '🥳' },
  { id: 'elegante', name: 'Elegante', bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#be123c', emoji: '🎁' },
  { id: 'tropical', name: 'Tropical', bg1: '#2dd4bf', bg2: '#0d9488', accent: '#fef9c3', emoji: '🌺' },
];
const STICKERS = ['🎂','🎈','🎉','🎁','🥳','🍰','🧁','🎊','💐','⭐','🎀','🕯️'];

function wrap(ctx:CanvasRenderingContext2D,text:string,max:number):string[]{const w=text.split(/\s+/);const l:string[]=[];let c='';for(const x of w){const t=c?`${c} ${x}`:x;if(t.length>max&&c){l.push(c);c=x;}else c=t;}if(c)l.push(c);return l;}

export function BirthdayCard(){
  const [tpl,setTpl]=useState(TPL[0]);
  const [sticker,setSticker]=useState('🎂');
  const [name,setName]=useState('');
  const [message,setMessage]=useState('¡Feliz cumpleaños! Que este nuevo año esté lleno de alegría y momentos inolvidables.');
  const [withQr,setWithQr]=useState(true);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const imgRef=useRef<HTMLInputElement>(null);
  const [photo,setPhoto]=useState<string|null>(null);

  function onPhoto(f:File){const r=new FileReader();r.onload=()=>setPhoto(String(r.result));r.readAsDataURL(f);}

  async function render(){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';for(let i=0;i<22;i++){ctx.font=`${32+(i%4)*14}px system-ui`;ctx.fillText(STICKERS[i%STICKERS.length],(i*431)%W,(i*257+110)%H);}
      ctx.font='150px system-ui';ctx.fillText(sticker,W/2,300);
      ctx.fillStyle=tpl.accent;ctx.font='bold 88px system-ui';ctx.fillText('¡Feliz cumpleaños!',W/2,470);
      ctx.fillStyle='#fff';ctx.font='bold 74px system-ui';ctx.fillText(name||'Para ti',W/2,590);
      const mx=90,mw=W-180,my=700;ctx.fillStyle='rgba(255,255,255,0.92)';ctx.beginPath();ctx.roundRect(mx,my,mw,440,32);ctx.fill();
      ctx.fillStyle='#292524';ctx.font='44px system-ui';ctx.textAlign='left';wrap(ctx,message,34).slice(0,7).forEach((l,i)=>ctx.fillText(l,mx+40,my+90+i*60));
      if(photo){try{const im=new Image();await new Promise<void>((res,rej)=>{im.onload=()=>res();im.onerror=()=>rej(new Error('p'));im.src=photo;});const s=Math.min(280/im.width,280/im.height);ctx.drawImage(im,mx+40,my+80,im.width*s,im.height*s);}catch{}}
      if(withQr){const q=await QRCode.toDataURL('https://citafuego.com/tools',{margin:1,width:200});const qi=new Image();await new Promise<void>((res,rej)=>{qi.onload=()=>res();qi.onerror=()=>rej(new Error('q'));qi.src=q;});ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(W/2-120,H-280,240,240,18);ctx.fill();ctx.drawImage(qi,W/2-100,H-260,200,200);}
      const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!b)throw new Error('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='cumpleanos.png';document.body.appendChild(a);a.click();a.remove();setNotice('Tarjeta descargada.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{TPL.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:'#fff'}}><span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong></button>)}</div>
    <div className="giftRow2"><label>Nombre<input value={name} onChange={e=>setName(e.target.value)} placeholder="María"/></label><label className="checkboxRow"><input type="checkbox" checked={withQr} onChange={e=>setWithQr(e.target.checked)}/><span>Incluir QR</span></label></div>
    <label>Mensaje<textarea rows={3} value={message} onChange={e=>setMessage(e.target.value.slice(0,400))}/></label>
    <div className="giftRow2"><div className="giftStickerRow">{STICKERS.slice(0,8).map(s=><button key={s} type="button" className={sticker===s?'selected':''} onClick={()=>setSticker(s)}>{s}</button>)}</div>
    <label>Foto (opcional)<input type="file" accept="image/*" ref={imgRef} hidden onChange={e=>{const f=e.target.files?.[0];if(f)onPhoto(f);}}/><button className="ghostButton" onClick={()=>imgRef.current?.click()}>Subir</button></label></div>
    <button className="ctaButton" disabled={busy} onClick={render}>{busy?'Generando…':'Descargar tarjeta PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
