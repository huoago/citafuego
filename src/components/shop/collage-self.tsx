'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export function PhotoCollage(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<string[]>([]);
  function onPhotos(files:FileList){
    Array.from(files).slice(0,9).forEach(f=>{const r=new FileReader();r.onload=()=>setPhotos(p=>[...p,String(r.result)]);r.readAsDataURL(f);});
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      if(photos.length<2){setNotice('Sube al menos 2 fotos.');setBusy(false);return;}
      const W=1080,H=1080;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
      const cols=Math.ceil(Math.sqrt(photos.length));const rows=Math.ceil(photos.length/cols);
      const cw=W/cols,ch=H/rows;
      for(let i=0;i<photos.length;i++){
        const im=new Image();im.src=photos[i];
        await new Promise<void>((res,rej)=>{im.onload=()=>res();im.onerror=()=>rej(new Error('img'));});
        const x=(i%cols)*cw,y=Math.floor(i/cols)*ch;
        const s=Math.min(cw/im.width,ch/im.height);const dw=im.width*s,dh=im.height*s;
        ctx.drawImage(im,x+(cw-dw)/2,y+(ch-dh)/2,dw,dh);
      }
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='collage-fotos.png';document.body.appendChild(a);a.click();a.remove();
      setNotice('Collage descargado (PNG 1080×1080).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Fotos (hasta 9)<input type="file" accept="image/*" multiple onChange={e=>{if(e.target.files)onPhotos(e.target.files);}}/></label>
    <p className="giftHint">{photos.length} fotos.</p>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar collage PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador.</p>
  </div>;
}

export function SelfDiscoveryBook(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const QUESTIONS=['¿Qué actividad te hace perder la noción del tiempo?','¿Cuál es tu mayor fortaleza?','¿Qué te gustaría mejorar?','¿Qué te da energía y qué te la quita?','¿Cuál es un valor innegociable para ti?','¿Qué sueño has postergado?','¿A quién admiras y por qué?','¿Qué hábito te acerca a tu mejor versión?','¿Qué miedo te gustaría superar?','¿Qué significa el éxito para ti?','¿Cómo describes tu propósito?','¿Qué te gustaría que dijeran de ti?'];
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=18;
      doc.setFillColor(76,29,149);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Manual de autoexploración',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      QUESTIONS.forEach((q,i)=>{
        if(y>H-30){doc.addPage();y=22;}
        doc.setFillColor(243,232,255);doc.roundedRect(M,y-9,W-M*2,24,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(91,33,182);
        doc.text(`${i+1}. ${q}`,M+8,y+2);
        y+=28;
      });
      doc.save('manual-autoexploracion.pdf');setNotice('Manual descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{QUESTIONS.length} preguntas de autoconocimiento y reflexión.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
