'use client';
import {useState,useRef} from 'react';
import QRCode from 'qrcode';

// Christmas card generator: parameterized SVG/CSS + Canvas rendering.
// All art is original (emoji/shapes/palettes), no paid AI, no external assets.

export type CardTemplate={id:string;name:string;bg1:string;bg2:string;accent:string;deco:string[];emoji:string};

export const CARD_TEMPLATES:CardTemplate[]=[
  {id:'classic-red-gold',name:'Clásico rojo y dorado',bg1:'#7f1d1d',bg2:'#b91c1c',accent:'#fbbf24',deco:['❄','🎄','⭐','🎁'],emoji:'🎄'},
  {id:'snowy-blue',name:'Noche de nieve',bg1:'#1e3a8a',bg2:'#3b82f6',accent:'#e0f2fe',deco:['❄','☃️','🌨','⭐'],emoji:'☃️'},
  {id:'forest-green',name:'Bosque verde',bg1:'#14532d',bg2:'#16a34a',accent:'#fef08a',deco:['🌲','🎄','⭐','🔔'],emoji:'🌲'},
  {id:'gingerbread',name:'Casita de jengibre',bg1:'#92400e',bg2:'#b45309',accent:'#fef3c7',deco:['🍪','🍭','🏠','⭐'],emoji:'🍪'},
  {id:'candy-cane',name:'Bastón de caramelo',bg1:'#dc2626',bg2:'#ef4444',accent:'#ffffff',deco:['🍬','🍭','❄','🎁'],emoji:'🍬'},
  {id:'golden-luxury',name:'Oro de lujo',bg1:'#713f12',bg2:'#a16207',accent:'#fde68a',deco:['✨','⭐','🎁','🕯️'],emoji:'✨'},
  {id:'midnight-star',name:'Noche estrellada',bg1:'#1e1b4b',bg2:'#312e81',accent:'#c7d2fe',deco:['⭐','🌙','✨','❄'],emoji:'🌙'},
  {id:'warm-cozy',name:'Cálido y acogedor',bg1:'#7c2d12',bg2:'#c2410c',accent:'#fed7aa',deco:['🕯️','🔥','🧣','☕'],emoji:'🕯️'},
  {id:'elegant-white',name:'Blanco elegante',bg1:'#f8fafc',bg2:'#e2e8f0',accent:'#b91c1c',deco:['❄','🎄','⭐','🔔'],emoji:'❄'},
  {id:'royal-purple',name:'Púrpura real',bg1:'#4c1d95',bg2:'#7c3aed',accent:'#f0abfc',deco:['👑','⭐','✨','🎁'],emoji:'👑'},
  {id:'crystal-winter',name:'Cristal de invierno',bg1:'#0c4a6e',bg2:'#0ea5e9',accent:'#bae6fd',deco:['💎','❄','✨','⭐'],emoji:'💎'},
  {id:'peru-fiesta',name:'Navidad peruana',bg1:'#881337',bg2:'#be123c',accent:'#fbbf24',deco:['🇵🇪','🎄','⭐','🎁'],emoji:'🇵🇪'},
  {id:'vintage-kraft',name:'Kraft vintage',bg1:'#92400e',bg2:'#a16207',accent:'#fef3c7',deco:['📜','🎄','🕯️','⭐'],emoji:'📜'},
  {id:'minimal-lines',name:'Minimalista',bg1:'#ffffff',bg2:'#f5f5f5',accent:'#16a34a',deco:['🌲','❄','⭐'],emoji:'🌲'},
  {id:'bokeh-lights',name:'Luces bokeh',bg1:'#1e293b',bg2:'#334155',accent:'#fbbf24',deco:['✨','🎇','🎄','🔔'],emoji:'🎇'},
  {id:'rose-romantic',name:'Rosa romántico',bg1:'#9d174d',bg2:'#db2777',accent:'#fbcfe8',deco:['💖','🌹','✨','🎁'],emoji:'🌹'},
  {id:'teal-modern',name:'Turquesa moderno',bg1:'#134e4a',bg2:'#0d9488',accent:'#99f6e4',deco:['🎄','❄','⭐','🔔'],emoji:'🎄'},
  {id:'sunset-festive',name:'Atardecer festivo',bg1:'#7c2d12',bg2:'#ea580c',accent:'#fde047',deco:['🌅','🎄','⭐','🎁'],emoji:'🌅'},
  {id:'emerald-gold',name:'Esmeralda y oro',bg1:'#065f46',bg2:'#059669',accent:'#fbbf24',deco:['🎄','✨','⭐','🔔'],emoji:'🎄'},
  {id:'nordic-folk',name:'Nórdico folk',bg1:'#7f1d1d',bg2:'#dc2626',accent:'#fef9c3',deco:['🦌','❄','⭐','🎄'],emoji:'🦌'},
];

const STICKERS=['🎅','🤶','🎄','⭐','🎁','🔔','❄','☃️','🦌','🕯️','🍪','🍭','✨','💖','🌟','🎉'];

function canvasToBlob(canvas:HTMLCanvasElement):Promise<Blob|null>{
  return new Promise(resolve=>canvas.toBlob(b=>resolve(b),'image/png'));
}
function wrap(ctx:CanvasRenderingContext2D,text:string,maxChars:number):string[]{
  const words=text.split(/\s+/);const lines:string[]=[];let cur='';
  for(const w of words){const t=cur?`${cur} ${w}`:w;if(t.length>maxChars&&cur){lines.push(cur);cur=w;}else cur=t;}
  if(cur)lines.push(cur);return lines;
}

export function CardGenerator(){
  const [tpl,setTpl]=useState(CARD_TEMPLATES[0]);
  const [recipient,setRecipient]=useState('');
  const [sender,setSender]=useState('');
  const [message,setMessage]=useState('¡Feliz Navidad! Te deseo un año lleno de alegría y momentos inolvidables.');
  const [sticker,setSticker]=useState('🎄');
  const [withQr,setWithQr]=useState(true);
  const [qrUrl,setQrUrl]=useState('https://citafuego.com/gifts/navidad');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [email,setEmail]=useState('');
  const [sendBusy,setSendBusy]=useState(false);
  const imgRef=useRef<HTMLInputElement>(null);
  const [photo,setPhoto]=useState<string|null>(null);

  async function onPhoto(f:File){
    const reader=new FileReader();
    reader.onload=()=>setPhoto(String(reader.result));
    reader.readAsDataURL(f);
  }

  async function sendByEmail(){
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){setNotice('Escribe un correo válido.');return;}
    setSendBusy(true);setNotice('');
    try{
      const res=await fetch('/api/gifts/send-result',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
        email,subject:`Tu tarjeta navideña (${tpl.name})`,text:`Para: ${recipient||'ti'}\nDe: ${sender||'con cariño'}\n\n${message}\n\n— CitaFuego Gifts`,
      })});
      const j=await res.json().catch(()=>null);
      if(res.ok)setNotice('Resultado enviado a tu correo. Revisa tu bandeja.');
      else setNotice(j?.error==='email_not_configured'?'El envío por correo aún no está configurado.':'No se pudo enviar el correo.');
    }catch{setNotice('No se pudo enviar el correo.');}
    finally{setSendBusy(false);}
  }

  async function render(ratio:'4:5'|'9:16'|'1:1'){
    setBusy(true);setNotice('');
    try{
      const W=1080;
      const H=ratio==='9:16'?1920:ratio==='4:5'?1350:1080;
      const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
      const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas_unsupported');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);
      ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      // scattered decorations
      ctx.textAlign='center';
      for(let i=0;i<26;i++){
        ctx.font=`${34+(i%4)*14}px system-ui`;
        ctx.fillText(tpl.deco[i%tpl.deco.length],(i*397)%W,(i*263+120)%H);
      }
      // main emoji
      ctx.font='150px system-ui';ctx.fillText(tpl.emoji,W/2,300);
      ctx.fillStyle=tpl.accent;ctx.font='bold 92px system-ui';
      ctx.fillText('¡Feliz Navidad!',W/2,480);
      ctx.fillStyle='#fff';ctx.font='bold 72px system-ui';
      ctx.fillText(recipient||'Para ti',W/2,600);
      // message card
      const mx=90,mw=W-180,my=700;
      ctx.fillStyle='rgba(255,255,255,0.92)';
      ctx.beginPath();ctx.roundRect(mx,my,mw,520,32);ctx.fill();
      ctx.fillStyle='#292524';ctx.font='44px system-ui';ctx.textAlign='left';
      const lines=wrap(ctx,message,34).slice(0,10);
      lines.forEach((l,i)=>ctx.fillText(l,mx+40,my+90+i*60));
      ctx.textAlign='right';ctx.font='40px system-ui';ctx.fillStyle='#7f1d1d';
      ctx.fillText(`— ${sender||'Con cariño'}`,W-120,my+480);
      // photo (optional) drawn over message area
      if(photo){
        try{
          const im=new Image();
          await new Promise<void>((res,rej)=>{im.onload=()=>res();im.onerror=()=>rej(new Error('photo'));im.src=photo;});
          const s=Math.min(300/im.width,300/im.height);
          ctx.drawImage(im,mx+40,my+80,im.width*s,im.height*s);
        }catch{}
      }
      // QR
      if(withQr){
        const q=await QRCode.toDataURL(qrUrl,{margin:1,width:220,color:{dark:tpl.accent,light:'#ffffff'}});
        const qi=new Image();
        await new Promise<void>((res,rej)=>{qi.onload=()=>res();qi.onerror=()=>rej(new Error('qr'));qi.src=q;});
        ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(W/2-130,H-300,260,260,20);ctx.fill();
        ctx.drawImage(qi,W/2-110,H-280,220,220);
      }
      const blob=await canvasToBlob(canvas);if(!blob)throw new Error('blob_failed');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`tarjeta-${tpl.id}-${ratio.replace(':','x')}.png`;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      setNotice('Tarjeta descargada. Compártela por WhatsApp o tus Stories.');
    }catch(e){setNotice('No se pudo generar la tarjeta: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">
      {CARD_TEMPLATES.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:'#fff'}}>
        <span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong>
      </button>)}
    </div>
    <div className="giftRow2">
      <label>Para<input value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="María"/></label>
      <label>De<input value={sender} onChange={e=>setSender(e.target.value)} placeholder="Con cariño"/></label>
    </div>
    <label>Mensaje<textarea rows={3} value={message} onChange={e=>setMessage(e.target.value.slice(0,400))}/></label>
    <div className="giftStickerRow">{STICKERS.map(s=><button key={s} type="button" className={sticker===s?'selected':''} onClick={()=>setSticker(s)}>{s}</button>)}</div>
    <div className="giftRow2">
      <label className="checkboxRow"><input type="checkbox" checked={withQr} onChange={e=>setWithQr(e.target.checked)}/><span>Incluir código QR</span></label>
      <label>Foto (opcional)<input type="file" accept="image/*" ref={imgRef} hidden onChange={e=>{const f=e.target.files?.[0];if(f)onPhoto(f);}}/><button className="ghostButton" onClick={()=>imgRef.current?.click()}>Subir foto</button></label>
    </div>
    {withQr?<label>Enlace del QR<input value={qrUrl} onChange={e=>setQrUrl(e.target.value)}/></label>:null}
    <div className="marketingActions">
      <button className="ctaButton" disabled={busy} onClick={()=>render('4:5')}>{busy?'Generando…':'Descargar tarjeta (4:5)'}</button>
      <button className="ghostButton" disabled={busy} onClick={()=>render('9:16')}>Story 9:16</button>
      <button className="ghostButton" disabled={busy} onClick={()=>render('1:1')}>Cuadrado 1:1</button>
    </div>
    {notice?<p className="giftHint">{notice}</p>:null}
    <div className="giftRow2">
      <label>Enviar resultado a tu correo<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com"/></label>
      <button className="ghostButton" disabled={sendBusy} onClick={sendByEmail}>{sendBusy?'Enviando…':'Enviar por correo'}</button>
    </div>
  </div>;
}
