'use client';
// Keepsake export: renders all UNLOCKED messages into a downloadable PNG
// entirely in the browser (Canvas). Free for everyone; the future HD keepsake
// SKU (GIFT_KEEPSAKE_HD) will add print-quality output and remains inactive
// until payment credentials are verified.
import {useState} from 'react';
import { jsPDF } from 'jspdf';
import type {GiftMessage} from '@/lib/gifts/client';

export function useKeepsake(){
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function downloadPdf(messages:GiftMessage[],title:string,slug:string){
    setBusy(true);setNotice('');
    try{
      if(!messages.length){setNotice('Aún no hay mensajes desbloqueados para el recuerdo.');return;}
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=20;
      // cover
      doc.setFillColor(127,29,29);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(28);
      doc.text(title,W/2,120,{align:'center'});
      doc.setFontSize(16);doc.setFont('helvetica','normal');
      doc.text(`Recuerdo digital · CitaFuego Gifts · ${messages.length} mensajes`,W/2,140,{align:'center'});
      doc.setFontSize(11);
      doc.text('citafuego.com/gifts/s/'+slug,W/2,H-20,{align:'center'});
      // message pages (2 per page)
      let y=30;
      let firstOnPage=true;
      for(const m of messages){
        const cardH=90;
        if(!firstOnPage && y+cardH>H-20){doc.addPage();y=30;firstOnPage=true;}
        doc.setDrawColor(180,150,120);doc.setLineWidth(0.4);
        doc.roundedRect(M,y,W-M*2,cardH,4,4);
        doc.setTextColor(127,29,29);doc.setFont('helvetica','bold');doc.setFontSize(14);
        doc.text(`#${m.position} · ${(m.nickname??'Anónimo').slice(0,40)}`,M+8,y+10);
        doc.setTextColor(40,40,40);doc.setFont('helvetica','normal');doc.setFontSize(11);
        const body=doc.splitTextToSize(m.body,W-M*2-16);
        doc.text(body.slice(0,4),M+8,y+22);
        if(m.sticker){doc.setFontSize(16);doc.text(m.sticker,W-M-14,y+14,{align:'right'});}
        y+=cardH+10;firstOnPage=false;
      }
      doc.save(`recuerdo-${slug}.pdf`);
      setNotice('PDF descargado. La versión HD para imprimir (S/9.99) se habilitará tras la verificación de pago.');
    }catch(e){
      setNotice('No se pudo generar el PDF: '+String((e as Error).message));
    }finally{setBusy(false);}
  }

  async function download(messages:GiftMessage[],title:string,slug:string){
    setBusy(true);setNotice('');
    try{
      if(!messages.length){setNotice('Aún no hay mensajes desbloqueados para el recuerdo.');return;}
      const W=1080;
      const cardH=300;
      const H=320+cardH*messages.length+180;
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('canvas_unsupported');
      const grad=ctx.createLinearGradient(0,0,0,H);
      grad.addColorStop(0,'#7f1d1d');grad.addColorStop(0.12,'#b91c1c');grad.addColorStop(1,'#f59e0b');
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';
      ctx.fillStyle='#fff';ctx.font='bold 72px system-ui';
      ctx.fillText(title,W/2,130);
      ctx.font='44px system-ui';ctx.fillStyle='rgba(255,255,255,0.9)';
      ctx.fillText(`Recuerdo digital · CitaFuego Gifts · ${messages.length} mensajes`,W/2,210);
      let y=320;
      for(const m of messages){
        ctx.fillStyle='#ffffff';
        ctx.beginPath();ctx.roundRect(60,y-70,W-120,cardH-24,28);ctx.fill();
        ctx.fillStyle='#7f1d1d';ctx.textAlign='left';
        ctx.font='bold 40px system-ui';
        const who=m.nickname??'Anónimo';
        ctx.fillText(`#${m.position} · ${who.length>28?who.slice(0,27)+'…':who}`,110,y+8);
        ctx.font='38px system-ui';ctx.fillStyle='#292524';
        const text=wrap(ctx,m.body,54);
        let ty=y+74;
        for(const line of text.slice(0,4)){
          ctx.fillText(line,110,ty);
          ty+=52;
        }
        if(m.sticker){ctx.font='44px system-ui';ctx.fillText(m.sticker,W-130,y+40);}
        y+=cardH;
      }
      ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,0.85)';ctx.font='36px system-ui';
      ctx.fillText('citafuego.com/gifts/s/'+slug,W/2,y+70);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(b=>resolve(b),'image/png'));
      if(!blob)throw new Error('blob_failed');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=`recuerdo-${slug}.png`;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      setNotice('Recuerdo descargado. La versión HD para imprimir se habilitará como producto premium más adelante.');
    }catch(e){
      setNotice('No se pudo generar el recuerdo: '+String((e as Error).message));
    }finally{setBusy(false);}
  }
  return {downloadKeepsake:download,downloadPdf,busy,notice};
}

function wrap(ctx:CanvasRenderingContext2D,text:string,max:number):string[]{
  const words=text.split(/\s+/);
  const lines:string[]=[];
  let cur='';
  for(const w of words){
    const test=cur?`${cur} ${w}`:w;
    if(ctx.measureText(test).width>max*10&&cur){lines.push(cur);cur=w;}
    else cur=test;
  }
  if(cur)lines.push(cur);
  return lines;
}
