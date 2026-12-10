'use client';
import { useState } from 'react';
import QRCode from 'qrcode';
import { canvasBlob, downloadArtwork, artworkPdf, wrapArtworkText } from '@/lib/gifts/artwork';
import { editionFilename } from '@/lib/shop/edition-number';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';

type Tpl = { id: string; name: string; bg1: string; bg2: string; accent: string; ink: string; serif: boolean; emoji: string };

const TPL: Tpl[] = [
  { id: 'elegante', name: 'Elegante', bg1: '#1e293b', bg2: '#0f172a', accent: '#d4af37', ink: '#f8fafc', serif: true, emoji: '❦' },
  { id: 'boda', name: 'Boda', bg1: '#fdf2f8', bg2: '#fce7f3', accent: '#9d174d', ink: '#3b0030', serif: true, emoji: '❦' },
  { id: 'fiesta', name: 'Fiesta', bg1: '#f472b6', bg2: '#db2777', accent: '#fef9c3', ink: '#ffffff', serif: false, emoji: '🎉' },
  { id: 'navidad', name: 'Navidad', bg1: '#7f1d1d', bg2: '#991b1b', accent: '#fbbf24', ink: '#fff7ed', serif: true, emoji: '❄' },
  { id: 'corporativo', name: 'Corporativo', bg1: '#1e3a8a', bg2: '#1d4ed8', accent: '#93c5fd', ink: '#ffffff', serif: false, emoji: '◈' },
  { id: 'graduacion', name: 'Graduación', bg1: '#4c1d95', bg2: '#7c3aed', accent: '#fde68a', ink: '#ffffff', serif: true, emoji: '🎓' },
  { id: 'minimal', name: 'Minimalista', bg1: '#ffffff', bg2: '#f1f5f9', accent: '#0f172a', ink: '#0f172a', serif: false, emoji: '○' },
  { id: 'rustico', name: 'Rústico', bg1: '#fef3c7', bg2: '#fde68a', accent: '#92400e', ink: '#451a03', serif: true, emoji: '🌿' },
  { id: 'tropical', name: 'Tropical', bg1: '#0f766e', bg2: '#14b8a6', accent: '#fef08a', ink: '#f0fdfa', serif: false, emoji: '🌺' },
];

const HEADING = "Georgia, 'Times New Roman', serif";
const BODY = 'system-ui, -apple-system, sans-serif';

export function InvitationGenerator({ wedding = false }: { wedding?: boolean } = {}){
  const edition = usePurchasedEdition();
  const [tpl,setTpl]=useState<Tpl>(wedding ? TPL[1] : TPL[0]);
  const [link,setLink]=useState('');
  const [event,setEvent]=useState('');
  const [date,setDate]=useState('');
  const [time,setTime]=useState('');
  const [place,setPlace]=useState('');
  const [msg,setMsg]=useState('¡Te esperamos! Confirma tu asistencia.');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string){
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  }
  function divider(ctx: CanvasRenderingContext2D, cx: number, y: number, color: string){
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 90, y); ctx.lineTo(cx - 14, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 14, y); ctx.lineTo(cx + 90, y); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(cx, y - 7); ctx.lineTo(cx + 7, y); ctx.lineTo(cx, y + 7); ctx.lineTo(cx - 7, y); ctx.closePath(); ctx.fill();
  }

  async function render(output: 'png' | 'pdf'){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      frame(ctx, 36, 36, W-72, H-72, tpl.accent);
      ctx.textAlign='center';
      ctx.fillStyle=tpl.ink; ctx.font=`110px ${BODY}`; ctx.fillText(tpl.emoji, W/2, 200);
      ctx.font=`bold 40px ${BODY}`; ctx.globalAlpha=0.85; ctx.fillText(wedding?'Nuestra boda':'Te invitamos a celebrar', W/2, 268); ctx.globalAlpha=1;
      ctx.fillStyle=tpl.accent; ctx.font=`bold 92px ${tpl.serif?HEADING:BODY}`;
      ctx.fillText(event||'Tu evento', W/2, 380, W-180);
      divider(ctx, W/2, 448, tpl.accent);
      const mx=120,mw=W-240,my=560;ctx.fillStyle='rgba(255,255,255,0.92)';ctx.beginPath();ctx.roundRect(mx,my,mw,470,28);ctx.fill();
      ctx.fillStyle='#292524';ctx.textAlign='left';ctx.font=`46px ${BODY}`;
      const dd = date ? new Date(date+'T00:00:00').toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'}) : '';
      let yy=my+92;
      if(dd){ctx.fillText(`📅 ${dd}`,mx+44,yy);yy+=72;}
      if(time){ctx.fillText(`🕒 ${time}`,mx+44,yy);yy+=72;}
      if(place){ctx.fillText(`📍 ${place}`,mx+44,yy,mw-88);yy+=72;}
      ctx.font=`36px ${BODY}`;
      const lines = wrapArtworkText(ctx, msg, mw - 88);
      if (lines.length > 4) { setNotice('Acorta el mensaje para que entre completo en la invitación.'); return; }
      lines.forEach((line, index) => ctx.fillText(line, mx+44, yy+8+index*44));
      const url = link.trim();
      if (wedding && url) {
        if (!/^https:\/\//i.test(url)) { setNotice('Usa un enlace HTTPS para confirmar asistencia.'); return; }
        const q = await QRCode.toDataURL(url, { margin: 2, width: 160 });
        const image = new Image();
        image.src = q;
        await image.decode();
        ctx.fillStyle = '#fff';
        ctx.fillRect(W/2-80, H-210, 160, 160);
        ctx.drawImage(image, W/2-80, H-210);
      }
      stampEditionCanvas(c, edition);
      const file = output === 'pdf' ? await artworkPdf([c]) : await canvasBlob(c);
      downloadArtwork(file, editionFilename('invitacion.' + output, edition));
      setNotice('Invitación descargada en ' + output.toUpperCase() + '.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{TPL.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:t.ink}}><span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong></button>)}</div>
    <label>Nombre del evento<input value={event} onChange={e=>setEvent(e.target.value)} placeholder="Cumpleaños de Ana"/></label>
    <div className="giftRow2"><label>Fecha<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Hora<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label></div>
    <label>Lugar<input value={place} onChange={e=>setPlace(e.target.value)} placeholder="Av. Principal 123"/></label>
    <label>Mensaje<textarea rows={2} value={msg} onChange={e=>setMsg(e.target.value.slice(0,200))}/></label>
    {wedding && <label>Enlace HTTPS para confirmar asistencia (opcional)
      <input type="url" value={link} onChange={(event) => setLink(event.target.value)} maxLength={450}/>
    </label>}
    <div className="marketingActions">
      <button className="ctaButton" disabled={busy} onClick={()=>render('png')}>{busy?'Generando…':'Descargar invitación PNG'}</button>
      {wedding && <button className="ghostButton" disabled={busy} onClick={()=>render('pdf')}>Descargar invitación PDF</button>}
    </div>
    {notice?<p role="status">{notice}</p>:null}
  </div>;
}
