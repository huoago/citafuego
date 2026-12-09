'use client';
import { freeAccess } from '@/lib/features/free-access';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';
import { useState } from 'react';
import QRCode from 'qrcode';
import { wrapArtworkText } from '@/lib/gifts/artwork';
import { jsPDF } from 'jspdf';

const TPL: { id: string; name: string; bg1: string; bg2: string; ink: string; emoji: string }[] = [
  { id: 'rosa', name: 'Rosa romántico', bg1: '#fdf2f8', bg2: '#fbcfe8', ink: '#9d174d', emoji: '💌' },
  { id: 'rojo', name: 'Rojo pasión', bg1: '#7f1d1d', bg2: '#b91c1c', ink: '#fff', emoji: '❤️' },
  { id: 'noche', name: 'Noche estrellada', bg1: '#1e1b4b', bg2: '#312e81', ink: '#e0e7ff', emoji: '🌙' },
  { id: 'clasico', name: 'Clásico', bg1: '#fff7ed', bg2: '#ffedd5', ink: '#7c2d12', emoji: '✉️' },
  { id: 'lavanda', name: 'Lavanda', bg1: '#f5f3ff', bg2: '#ddd6fe', ink: '#4c1d95', emoji: '💜' },
  { id: 'dorado', name: 'Dorado', bg1: '#fefce8', bg2: '#fde68a', ink: '#713f12', emoji: '✨' },
];

export function LoveLetter(){
  const edition = usePurchasedEdition();
  const fullAccess = freeAccess || Boolean(edition);
  const [tpl,setTpl]=useState(TPL[0]);
  const [to,setTo]=useState('');
  const [from,setFrom]=useState('');
  const [msg,setMsg]=useState('Querida persona: quería recordarte lo importante que eres para mí.');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function render(which:'png'|'pdf'){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W*(fullAccess?2:1);c.height=H*(fullAccess?2:1);const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      if (fullAccess) ctx.scale(2,2);
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.font='130px system-ui';ctx.fillText(tpl.emoji,W/2,240);
      ctx.fillStyle=tpl.ink;ctx.font='bold 76px system-ui';ctx.fillText('Para '+ (to||'ti'),W/2,420,W-180);
      const mx=110,mw=W-220,my=520;ctx.fillStyle='rgba(255,255,255,0.85)';ctx.beginPath();ctx.roundRect(mx,my,mw,640,28);ctx.fill();
      ctx.fillStyle='#292524';ctx.textAlign='left';
      let font = 44;
      let lines: string[] = [];
      for (; font >= 26; font -= 2) {
        ctx.font = font + 'px system-ui';
        lines = wrapArtworkText(ctx,msg,mw-80);
        if (lines.length * font * 1.36 <= 445) break;
      }
      if (font < 26) { setNotice('Acorta el texto para que se pueda leer completo.'); return; }
      lines.forEach((line,index)=>ctx.fillText(line,mx+40,my+68+index*font*1.36));
      ctx.textAlign='right';ctx.font='38px system-ui';
      ctx.fillText('— '+(from||'con amor'), W-150, my+583, mw-80);
      if (!fullAccess) {
        const image = new Image();
        image.src = await QRCode.toDataURL('https://citafuego.com/gifts',{margin:1,width:140});
        await image.decode();
        ctx.drawImage(image,W/2-66,H-143,132,132);
      }
      stampEditionCanvas(c, edition);
      if(which==='pdf'){const doc=new jsPDF({unit:'px',format:[W,H],hotfixes:['px_scaling']});doc.addImage(c.toDataURL('image/jpeg',0.9),'JPEG',0,0,W,H);const b=doc.output('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=editionFilename('carta-de-amor.pdf', edition);document.body.appendChild(a);a.click();a.remove();setNotice('PDF descargado.');}
      else{const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!b)throw new Error('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=editionFilename('carta-de-amor.png', edition);document.body.appendChild(a);a.click();a.remove();setNotice('PNG descargado.');}
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{TPL.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:t.ink}}><span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong></button>)}</div>
    <div className="giftRow2"><label>Para<input value={to} onChange={e=>setTo(e.target.value)} placeholder="Mi amor"/></label><label>De<input value={from} onChange={e=>setFrom(e.target.value)} placeholder="Con amor"/></label></div>
    <label>Tu mensaje<textarea rows={4} value={msg} onChange={e=>setMsg(e.target.value.slice(0,600))}/></label>
    <div className="marketingActions"><button className="ctaButton" disabled={busy} onClick={()=>render('png')}>{busy?'Generando…':'Descargar PNG'}</button><button className="ghostButton" disabled={busy} onClick={()=>render('pdf')}>Descargar PDF</button></div>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Escribe con tus propias palabras; la plantilla solo acompaña. Todo se genera en tu navegador.</p>
  </div>;
}
