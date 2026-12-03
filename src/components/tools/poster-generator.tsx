'use client';
import { useState } from 'react';
import QRCode from 'qrcode';

const BG: { id: string; c1: string; c2: string }[] = [
  { id: 'rojo', c1: '#7f1d1d', c2: '#b91c1c' },
  { id: 'azul', c1: '#1e3a8a', c2: '#3b82f6' },
  { id: 'violeta', c1: '#4c1d95', c2: '#7c3aed' },
  { id: 'verde', c1: '#14532d', c2: '#16a34a' },
  { id: 'negro', c1: '#0f172a', c2: '#334155' },
  { id: 'rosa', c1: '#9d174d', c2: '#db2777' },
];
const STICKERS = ['⭐','✨','🎉','🎁','❤️','🔥','🌟','💡','🎯','🚀','💬','📣'];
const SIZES = { '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] } as const;

export function PosterGenerator(){
  const [bg,setBg]=useState(BG[0]);
  const [title,setTitle]=useState('');
  const [sub,setSub]=useState('');
  const [sticker,setSticker]=useState('⭐');
  const [qrUrl,setQrUrl]=useState('https://citafuego.com');
  const [ratio,setRatio]=useState<keyof typeof SIZES>('9:16');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function render(){
    setBusy(true);setNotice('');
    try{
      const [W,H]=SIZES[ratio];const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,bg.c1);g.addColorStop(1,bg.c2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.font='150px system-ui';ctx.fillText(sticker,W/2,300);
      ctx.fillStyle='#fff';ctx.font='bold 92px system-ui';wrap(ctx,title||'Tu título',24).slice(0,3).forEach((l,i)=>ctx.fillText(l,W/2,480+i*120));
      if(sub){ctx.font='46px system-ui';ctx.fillStyle='rgba(255,255,255,0.9)';wrap(ctx,sub,36).slice(0,4).forEach((l,i)=>ctx.fillText(l,W/2,820+i*62));}
      const q=await QRCode.toDataURL(qrUrl,{margin:1,width:220});const qi=new Image();await new Promise<void>((res,rej)=>{qi.onload=()=>res();qi.onerror=()=>rej(new Error('q'));qi.src=q;});
      ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(W/2-130,H-300,260,260,20);ctx.fill();ctx.drawImage(qi,W/2-110,H-280,220,220);
      const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!b)throw new Error('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`poster-${ratio.replace(':','x')}.png`;document.body.appendChild(a);a.click();a.remove();setNotice('Póster descargado.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  function wrap(ctx:CanvasRenderingContext2D,text:string,max:number):string[]{const w=text.split(/\s+/);const l:string[]=[];let c='';for(const x of w){const t=c?`${c} ${x}`:x;if(t.length>max&&c){l.push(c);c=x;}else c=t;}if(c)l.push(c);return l;}

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{BG.map(b=><button key={b.id} type="button" className={`giftTemplateCard ${bg.id===b.id?'selected':''}`} onClick={()=>setBg(b)} style={{background:`linear-gradient(135deg,${b.c1},${b.c2})`,color:'#fff'}}><span>{b.id}</span></button>)}</div>
    <label>Título<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Tu mensaje principal"/></label>
    <label>Subtítulo<input value={sub} onChange={e=>setSub(e.target.value)} placeholder="Detalle opcional"/></label>
    <div className="giftStickerRow">{STICKERS.map(s=><button key={s} type="button" className={sticker===s?'selected':''} onClick={()=>setSticker(s)}>{s}</button>)}</div>
    <div className="giftRow2"><label>Enlace del QR<input value={qrUrl} onChange={e=>setQrUrl(e.target.value)}/></label>
    <label>Tamaño<select value={ratio} onChange={e=>setRatio(e.target.value as keyof typeof SIZES)}><option value="9:16">9:16 Story</option><option value="1:1">1:1</option><option value="4:5">4:5</option></select></label></div>
    <button className="ctaButton" disabled={busy} onClick={render}>{busy?'Generando…':'Descargar póster PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
