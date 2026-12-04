'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export function FamilyYearBook(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<string[]>([]);
  const [title,setTitle]=useState('');
  function onPhotos(files:FileList){
    Array.from(files).slice(0,30).forEach(f=>{const r=new FileReader();r.onload=()=>setPhotos(p=>[...p,String(r.result)]);r.readAsDataURL(f);});
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text(title||'Nuestro año en familia',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=20;
      for(const p of photos){
        const im=new Image();im.src=p;
        await new Promise<void>((res,rej)=>{im.onload=()=>res();im.onerror=()=>rej(new Error('img'));});
        const ih=80;const iw=Math.min(W-M*2,im.width*(ih/im.height));
        if(y+ih+10>H-12){doc.addPage();y=20;}
        doc.setDrawColor(220,220,220);doc.roundedRect(M,y-4,iw+8,ih+8,3,3);
        doc.addImage(p,'JPEG',M+4,y,iw,ih);
        y+=ih+12;
      }
      doc.save('libro-familiar-anual.pdf');setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Título<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Nuestro año en familia"/></label>
    <label>Fotos (hasta 30)<input type="file" accept="image/*" multiple onChange={e=>{if(e.target.files)onPhotos(e.target.files);}}/></label>
    <p className="giftHint">{photos.length} fotos.</p>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar libro PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador.</p>
  </div>;
}

const STICKERS=['🎉','🎂','🎈','🎁','⭐','🌟','❤️','💛','💚','💙','💜','🧡','✨','🔥','🍀','🌈','☀️','🌙','❄️','🌺','🌻','🍕','🍩','🍦','🐶','🐱','🐰','🦄','🐼','🐧','🦋','🐢','🚀','🎨','🎵','⚽','🏆','📚','💡','🔑','🎯','🏖️','🌊','🍃','🌸','🍓','🍉','🥳','😍','😎'];
export function StickerPack(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const W=1080,H=1350;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';
      const cols=5,size=200;
      STICKERS.forEach((s,i)=>{
        const x=(i%cols)*size+size/2,y=Math.floor(i/cols)*size+size/2;
        ctx.font='120px system-ui';ctx.fillText(s,x,y);
        ctx.strokeStyle='#eee';ctx.strokeRect(x-size/2,y-size/2,size,size);
      });
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='pack-stickers.png';document.body.appendChild(a);a.click();a.remove();
      setNotice('Pack descargado (PNG).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{STICKERS.length} stickers (emojis Unicode) en una hoja recortable.</p>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar pack PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Los emojis Unicode son de uso libre; la composición es original.</p>
  </div>;
}
