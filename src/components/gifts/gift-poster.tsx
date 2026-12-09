'use client';
// Share poster + QR generation. Rendered entirely in the browser (Canvas + SVG),
// no server cost, no third-party calls. The QR encodes only the share URL.
import {useState} from 'react';
import QRCode from 'qrcode';
import { stampEditionCanvas } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';

function canvasToBlob(canvas:HTMLCanvasElement):Promise<Blob|null>{
  return new Promise(resolve=>canvas.toBlob(b=>resolve(b),'image/png'));
}

export function useGiftPoster(){
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function downloadPoster(opts:{slug:string;title:string;ratio:'9:16'|'1:1';edition?:string;gold?:boolean}){
    setBusy(true);setNotice('');
    try{
      const url=`https://citafuego.com/gifts/s/${opts.slug}`;
      const qrData=await QRCode.toDataURL(url,{margin:1,width:420,color:{dark:'#7f1d1d',light:'#ffffff'}});
      const img=new Image();
      await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('qr_failed'));img.src=qrData;});
      const ratio=opts.ratio;
      const gold=opts.gold || Boolean(opts.edition);
      const W=1080;
      const H=ratio==='9:16'?1920:1080;
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('canvas_unsupported');
      // background gradient
      const grad=ctx.createLinearGradient(0,0,W,H);
      grad.addColorStop(0,gold?'#35210d':'#7f1d1d');
      grad.addColorStop(0.55,gold?'#805019':'#b91c1c');
      grad.addColorStop(1,gold?'#bb812a':'#f59e0b');
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
      // snow dots (deterministic)
      ctx.fillStyle='rgba(255,255,255,0.85)';
      for(let i=0;i<90;i++){
        const x=(i*137.5)%W;const y=(i*61.3)%H;
        ctx.beginPath();ctx.arc(x,y,2.2+(i%3),0,Math.PI*2);ctx.fill();
      }
      // emoji header
      ctx.font='120px system-ui';ctx.textAlign='center';
      ctx.fillText('🎁',W/2,240);
      ctx.fillStyle='#ffffff';
      ctx.font='bold 88px system-ui';
      const title=opts.title.length>26?opts.title.slice(0,25)+'…':opts.title;
      ctx.fillText(title,W/2,420);
      ctx.font='52px system-ui';ctx.fillStyle='rgba(255,255,255,0.92)';
      ctx.fillText(gold?'CitaFuego · Edición dorada':'CitaFuego Gifts · Gratis y sin registro',W/2,520);
      // QR card
      const qrSize=ratio==='9:16'?640:520;
      const qx=(W-qrSize)/2;
      const qy=ratio==='9:16'?640:280;
      ctx.fillStyle='#ffffff';
      ctx.beginPath();
      ctx.roundRect(qx-40,qy-40,qrSize+80,qrSize+220,40);
      ctx.fill();
      ctx.drawImage(img,qx,qy,qrSize,qrSize);
      ctx.fillStyle='#7f1d1d';
      ctx.font='bold 56px system-ui';ctx.textAlign='center';
      ctx.fillText('Escanea y deja tu mensaje',W/2,qy+qrSize+90);
      ctx.font='40px system-ui';ctx.fillStyle='#525252';
      ctx.fillText('citafuego.com/gifts/s/'+opts.slug,W/2,qy+qrSize+170);
      stampEditionCanvas(canvas, opts.edition);
      const blob=await canvasToBlob(canvas);
      if(!blob)throw new Error('blob_failed');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=editionFilename(`citafuego-${opts.slug}-${opts.ratio.replace(':','x')}.png`, opts.edition);
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      setNotice('Póster descargado. Compártelo en tus Stories o estados.');
    }catch(e){
      setNotice('No se pudo generar el póster: '+String((e as Error).message));
    }finally{setBusy(false);}
  }
  return {downloadPoster,busy,notice};
}
