'use client';
import { useState } from 'react';
import QRCode from 'qrcode';
import { canvasBlob, downloadArtwork, artworkPdf, wrapArtworkText } from '@/lib/gifts/artwork';
import { editionFilename } from '@/lib/shop/edition-number';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';

const TPL: { id: string; name: string; bg1: string; bg2: string; accent: string; emoji: string }[] = [
  { id: 'elegante', name: 'Elegante', bg1: '#334155', bg2: '#0f172a', accent: '#fbbf24', emoji: '💌' },
  { id: 'fiesta', name: 'Fiesta', bg1: '#f472b6', bg2: '#db2777', accent: '#fef9c3', emoji: '🎉' },
  { id: 'boda', name: 'Boda', bg1: '#fdf2f8', bg2: '#fbcfe8', accent: '#9d174d', emoji: '💍' },
  { id: 'corporativo', name: 'Corporativo', bg1: '#1e3a8a', bg2: '#1d4ed8', accent: '#e0f2fe', emoji: '🏢' },
  { id: 'navidad', name: 'Navidad', bg1: '#7f1d1d', bg2: '#b91c1c', accent: '#fbbf24', emoji: '🎄' },
  { id: 'graduacion', name: 'Graduación', bg1: '#4c1d95', bg2: '#7c3aed', accent: '#fde68a', emoji: '🎓' },
];


export function InvitationGenerator({ wedding = false }: { wedding?: boolean } = {}){
  const edition = usePurchasedEdition();
  const [tpl,setTpl]=useState(wedding ? TPL[2] : TPL[0]);
  const [link,setLink]=useState('');
  const [event,setEvent]=useState('');
  const [date,setDate]=useState('');
  const [time,setTime]=useState('');
  const [place,setPlace]=useState('');
  const [msg,setMsg]=useState('¡Te esperamos! Confirma tu asistencia.');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function render(output: 'png' | 'pdf'){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.font='110px system-ui';ctx.fillText(tpl.emoji,W/2,220);
      ctx.fillStyle=tpl.accent;ctx.font='bold 84px system-ui';ctx.fillText('Invitación',W/2,380);
      ctx.fillStyle='#fff';ctx.font='bold 88px system-ui';ctx.fillText(event||'Tu evento',W/2,520,W-140);
      const mx=90,mw=W-180,my=600;ctx.fillStyle='rgba(255,255,255,0.94)';ctx.beginPath();ctx.roundRect(mx,my,mw,500,32);ctx.fill();
      ctx.fillStyle='#292524';ctx.textAlign='left';ctx.font='46px system-ui';
      if(date)ctx.fillText(`📅 ${new Date(date+'T00:00:00').toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'})}`,mx+40,my+90);
      if(time)ctx.fillText(`🕒 ${time}`,mx+40,my+150);
      if(place)ctx.fillText(`📍 ${place}`,mx+40,my+210,mw-80);
      ctx.font='34px system-ui';
      const lines = wrapArtworkText(ctx, msg, mw - 80);
      if (lines.length > 5) { setNotice('Acorta el mensaje para que entre completo en la invitación.'); return; }
      lines.forEach((line, index) => ctx.fillText(line, mx+40, my+258+index*38));
      const url = link.trim();
      if (wedding && url) {
        if (!/^https:\/\//i.test(url)) { setNotice('Usa un enlace HTTPS para confirmar asistencia.'); return; }
        const q = await QRCode.toDataURL(url, { margin: 2, width: 168 });
        const image = new Image();
        image.src = q;
        await image.decode();
        ctx.fillStyle = '#fff';
        ctx.fillRect(W/2-84, H-222, 168, 168);
        ctx.drawImage(image, W/2-84, H-222);
      }
      stampEditionCanvas(c, edition);
      const file = output === 'pdf' ? await artworkPdf([c]) : await canvasBlob(c);
      downloadArtwork(file, editionFilename('invitacion.' + output, edition));
      setNotice('Invitación descargada en ' + output.toUpperCase() + '.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{TPL.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:'#fff'}}><span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong></button>)}</div>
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
