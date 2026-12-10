'use client';
import { freeAccess } from '@/lib/features/free-access';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';
import { useState } from 'react';
import QRCode from 'qrcode';

const BG: { id: string; name: string; c1: string; c2: string; ink: string; accent: string }[] = [
  { id: 'rojo', name: 'Rojo', c1: '#7f1d1d', c2: '#b91c1c', ink: '#ffffff', accent: '#fecaca' },
  { id: 'azul', name: 'Azul', c1: '#1e3a8a', c2: '#3b82f6', ink: '#ffffff', accent: '#bfdbfe' },
  { id: 'violeta', name: 'Violeta', c1: '#4c1d95', c2: '#7c3aed', ink: '#ffffff', accent: '#ddd6fe' },
  { id: 'verde', name: 'Verde', c1: '#14532d', c2: '#16a34a', ink: '#ffffff', accent: '#bbf7d0' },
  { id: 'negro', name: 'Negro', c1: '#0f172a', c2: '#334155', ink: '#ffffff', accent: '#e2e8f0' },
  { id: 'rosa', name: 'Rosa', c1: '#9d174d', c2: '#db2777', ink: '#ffffff', accent: '#fbcfe8' },
  { id: 'oro', name: 'Oro', c1: '#78350f', c2: '#b45309', ink: '#fffbeb', accent: '#fde68a' },
  { id: 'teal', name: 'Turquesa', c1: '#134e4a', c2: '#0d9488', ink: '#f0fdfa', accent: '#99f6e4' },
  { id: 'crema', name: 'Crema', c1: '#fdf6ec', c2: '#fef3c7', ink: '#292524', accent: '#b45309' },
];
const STICKERS = ['⭐','✨','🎉','🎁','❤️','🔥','🌟','💡','🎯','🚀','💬','📣'];
const SIZES = { '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] } as const;
const HEADING = "Georgia, 'Times New Roman', serif";

export function PosterGenerator({ wallpaper = false }: { wallpaper?: boolean } = {}){
  const edition = usePurchasedEdition();
  const fullAccess = freeAccess || Boolean(edition);
  const [bg,setBg]=useState(BG[0]);
  const [title,setTitle]=useState('');
  const [sub,setSub]=useState('');
  const [sticker,setSticker]=useState('⭐');
  const [qrUrl,setQrUrl]=useState(wallpaper || fullAccess ? '' : 'https://citafuego.com');
  const [ratio,setRatio]=useState<keyof typeof SIZES>('9:16');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string){
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1; ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
  }
  function divider(ctx: CanvasRenderingContext2D, cx: number, y: number, color: string){
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 100, y); ctx.lineTo(cx - 16, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 16, y); ctx.lineTo(cx + 100, y); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(cx, y - 8); ctx.lineTo(cx + 8, y); ctx.lineTo(cx, y + 8); ctx.lineTo(cx - 8, y); ctx.closePath(); ctx.fill();
  }

  async function render(){
    setBusy(true);setNotice('');
    try{
      const [W,H]=SIZES[ratio];const c=document.createElement('canvas');
      const scale = fullAccess ? 2 : 1;
      c.width=W*scale;c.height=H*scale;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      ctx.scale(scale,scale);
      const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,bg.c1);g.addColorStop(1,bg.c2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      frame(ctx, 30, 30, W-60, H-60, bg.accent);
      ctx.textAlign='center';
      ctx.fillStyle=bg.ink; ctx.font='120px system-ui'; ctx.fillText(sticker, W/2, H*.16);
      ctx.font=`bold 34px system-ui`; ctx.globalAlpha=0.85; ctx.fillText('CitaFuego', W/2, H*.22); ctx.globalAlpha=1;
      ctx.fillStyle=bg.ink; ctx.font=`bold 88px ${HEADING}`;
      wrap(ctx, title || 'Tu título', 20).slice(0,3).forEach((l,i)=>ctx.fillText(l, W/2, H*.32 + i*96, W-130));
      divider(ctx, W/2, H*.32 + 3*96 + 10, bg.accent);
      if(sub){
        ctx.font='46px system-ui'; ctx.fillStyle=bg.ink; ctx.globalAlpha=0.92;
        wrap(ctx, sub, 34).slice(0,3).forEach((l,i)=>ctx.fillText(l, W/2, H*.58 + i*46, W-150));
        ctx.globalAlpha=1;
      }
      if (!wallpaper && qrUrl.trim()) {
        const url = new URL(qrUrl.trim());
        if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Usa un enlace HTTP o HTTPS.');
        const qi=new Image();
        qi.src=await QRCode.toDataURL(url.href,{margin:2,width:420});
        await qi.decode();
        const qrSize = H < 1200 ? 155 : 200;
        ctx.fillStyle='#fff'; ctx.fillRect((W-qrSize)/2-12, H-qrSize-69, qrSize+24, qrSize+24);
        ctx.drawImage(qi,(W-qrSize)/2,H-qrSize-57,qrSize,qrSize);
      }
      stampEditionCanvas(c, edition);
      const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!b)throw new Error('blob');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=editionFilename(`poster-${ratio.replace(':','x')}.png`, edition);document.body.appendChild(a);a.click();a.remove();setNotice('Póster descargado.');
    }catch(e){setNotice('No se pudo generar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  function wrap(ctx:CanvasRenderingContext2D,text:string,max:number):string[]{const w=text.split(/\s+/);const l:string[]=[];let c='';for(const x of w){const t=c?`${c} ${x}`:x;if(t.length>max&&c){l.push(c);c=x;}else c=t;}if(c)l.push(c);return l;}

  return <div className="giftPanel">
    <div className="giftTemplateGrid">{BG.map(b=><button key={b.id} type="button" className={`giftTemplateCard ${bg.id===b.id?'selected':''}`} onClick={()=>setBg(b)} style={{background:`linear-gradient(135deg,${b.c1},${b.c2})`,color:b.ink}}><span>{b.name}</span></button>)}</div>
    <label>Título<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Tu mensaje principal"/></label>
    <label>Subtítulo<input value={sub} onChange={e=>setSub(e.target.value)} placeholder="Detalle opcional"/></label>
    <div className="giftStickerRow">{STICKERS.map(s=><button key={s} type="button" className={sticker===s?'selected':''} onClick={()=>setSticker(s)}>{s}</button>)}</div>
    <div className="giftRow2">{!wallpaper && <label>Enlace del QR (opcional)<input type="url" value={qrUrl} onChange={e=>setQrUrl(e.target.value)}/></label>}
    <label>Tamaño<select value={ratio} onChange={e=>setRatio(e.target.value as keyof typeof SIZES)}><option value="9:16">9:16 Story</option><option value="1:1">1:1</option><option value="4:5">4:5</option></select></label></div>
    <button className="ctaButton" disabled={busy} onClick={render}>{busy?'Generando…':'Descargar póster PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
