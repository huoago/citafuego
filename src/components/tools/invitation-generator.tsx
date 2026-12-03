'use client';
import { useState } from 'react';
import QRCode from 'qrcode';

const TPL: { id: string; name: string; bg1: string; bg2: string; accent: string; emoji: string }[] = [
  { id: 'elegante', name: 'Elegante', bg1: '#334155', bg2: '#0f172a', accent: '#fbbf24', emoji: '💌' },
  { id: 'fiesta', name: 'Fiesta', bg1: '#f472b6', bg2: '#db2777', accent: '#fef9c3', emoji: '🎉' },
  { id: 'boda', name: 'Boda', bg1: '#fdf2f8', bg2: '#fbcfe8', accent: '#9d174d', emoji: '💍' },
  { id: 'corporativo', name: 'Corporativo', bg1: '#1e3a8a', bg2: '#1d4ed8', accent: '#e0f2fe', emoji: '🏢' },
  { id: 'navidad', name: 'Navidad', bg1: '#7f1d1d', bg2: '#b91c1c', accent: '#fbbf24', emoji: '🎄' },
  { id: 'graduacion', name: 'Graduación', bg1: '#4c1d95', bg2: '#7c3aed', accent: '#fde68a', emoji: '🎓' },
];

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] { const w=text.split(/\s+/); const l:string[]=[]; let c=''; for(const x of w){const t=c?`${c} ${x}`:x; if(t.length>max&&c){l.push(c);c=x;} else c=t;} if(c)l.push(c); return l; }

export function InvitationGenerator(){
  const [tpl,setTpl]=useState(TPL[0]);
  const [event,setEvent]=useState('');
  const [date,setDate]=useState('');
  const [time,setTime]=useState('');
  const [place,setPlace]=useState('');
  const [msg,setMsg]=useState('¡Te esperamos! Confirma tu asistencia.');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function render(){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,tpl.bg1);g.addColorStop(1,tpl.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.font='110px system-ui';ctx.fillText(tpl.emoji,W/2,220);
      ctx.fillStyle=tpl.accent;ctx.font='bold 84px system-ui';ctx.fillText('Invitación',W/2,380);
      ctx.fillStyle='#fff';ctx.font='bold 96px system-ui';ctx.fillText(event||'Tu evento',W/2,520);
      const mx=90,mw=W-180,my=600;ctx.fillStyle='rgba(255,255,255,0.94)';ctx.beginPath();ctx.roundRect(mx,my,mw,500,32);ctx.fill();
      ctx.fillStyle='#292524';ctx.textAlign='left';ctx.font='46px system-ui';
      if(date)ctx.fillText(`📅 ${new Date(date+'T00:00:00').toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'})}`,mx+40,my+90);
      if(time)ctx.fillText(`🕒 ${time}`,mx+40,my+150);
      if(place)ctx.fillText(`📍 ${place}`,mx+40,my+210);
      ctx.font='42px system-ui';wrap(ctx,msg,36).slice(0,4).forEach((l,i)=>ctx.fillText(l,mx+40,my+270+i*56));
      const q=await QRCode.toDataURL('https://citafuego.com/tools/invitaciones-digitales',{margin:1,width:180});const qi=new Image();await new Promise<void>((res,rej)=>{qi.onload=()=>res();qi.onerror=()=>rej(new Error('q'));qi.src=q;});
      ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(W/2-110,H-250,220,220,16);ctx.fill();ctx.drawImage(qi,W/2-90,H-230,180,180);
      const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!b)throw new Error('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='invitacion.png';document.body.appendChild(a);a.click();a.remove();setNotice('Invitación descargada en PNG.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{TPL.map(t=><button key={t.id} type="button" className={`giftTemplateCard ${tpl.id===t.id?'selected':''}`} onClick={()=>setTpl(t)} style={{background:`linear-gradient(135deg,${t.bg1},${t.bg2})`,color:'#fff'}}><span className="giftTemplateEmoji">{t.emoji}</span><strong>{t.name}</strong></button>)}</div>
    <label>Nombre del evento<input value={event} onChange={e=>setEvent(e.target.value)} placeholder="Cumpleaños de Ana"/></label>
    <div className="giftRow2"><label>Fecha<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Hora<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label></div>
    <label>Lugar<input value={place} onChange={e=>setPlace(e.target.value)} placeholder="Av. Principal 123"/></label>
    <label>Mensaje<textarea rows={2} value={msg} onChange={e=>setMsg(e.target.value.slice(0,200))}/></label>
    <button className="ctaButton" disabled={busy} onClick={render}>{busy?'Generando…':'Descargar invitación PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">6 plantillas originales. La confirmación (RSVP) en línea estará disponible próximamente; por ahora descarga y comparte la imagen.</p>
  </div>;
}
