'use client';
import { LocalRights } from './local-rights';
import { freeAccess } from '@/lib/features/free-access';
import { editionFilename } from '@/lib/shop/edition-number';
import { stampEditionCanvas, saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { addAlbumPhoto, selectLocalPhotos, shopPhotoTypes } from '@/lib/shop/personal-photos';
import { jsPDF } from 'jspdf';

export function FamilyYearBook({ wedding = false }: { wedding?: boolean } = {}){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<File[]>([]);
  const [title,setTitle]=useState('');
  const [dedication,setDedication]=useState('');
  function onPhotos(files: FileList | null) {
    try { setPhotos(selectLocalPhotos(files, 30)); setNotice(''); }
    catch (error) { setPhotos([]); setNotice((error as Error).message); }
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text(doc.splitTextToSize(title.trim() || (wedding ? 'Nuestro álbum de boda' : 'Nuestro año en familia'), 158),
        W/2,116,{align:'center'});
      if (wedding && dedication.trim()) {
        doc.setFont('helvetica','normal');
        doc.setFontSize(12);
        doc.text(doc.splitTextToSize(dedication.trim(),150),W/2,174,{align:'center'});
      }
      if (photos.length) doc.addPage();
      doc.setTextColor(30,30,30);
      let y=20;
      for (const photo of photos) {
        if (y+96>H-12) { doc.addPage(); y=22; }
        await addAlbumPhoto(doc,photo,M+4,y,85);
        y+=96;
      }
      saveEditionPdf(doc, wedding ? 'album-boda.pdf' : 'libro-familiar-anual.pdf', edition);setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  const [consent,setConsent]=useState(false);
  return <div className="giftPanel">
    <label>Título<input value={title} maxLength={70} onChange={e=>setTitle(e.target.value)} placeholder={wedding ? 'Nuestro álbum de boda' : 'Nuestro año en familia'}/></label>
    {wedding && <label>Dedicatoria<textarea rows={3} maxLength={280} value={dedication} onChange={(event)=>setDedication(event.target.value)}/></label>}
    <label>Fotos (hasta 30)<input type="file" accept={shopPhotoTypes} multiple onChange={e=>onPhotos(e.target.files)}/></label>
    <p className="giftHint">{photos.length} fotos.</p>
    <LocalRights onChange={setConsent}/>
    <button className="ctaButton" disabled={busy || !consent || !photos.length} onClick={dl}>{busy?'Generando…':freeAccess || edition ? 'Descargar libro PDF' : 'Descargar libro PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador.</p>
  </div>;
}

const STICKERS=['🎉','🎂','🎈','🎁','⭐','🌟','❤️','💛','💚','💙','💜','🧡','✨','🔥','🍀','🌈','☀️','🌙','❄️','🌺','🌻','🍕','🍩','🍦','🐶','🐱','🐰','🦄','🐼','🐧','🦋','🐢','🚀','🎨','🎵','⚽','🏆','📚','💡','🔑','🎯','🏖️','🌊','🍃','🌸','🍓','🍉','🥳','😍','😎'];
export function StickerPack(){
  const edition = usePurchasedEdition();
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
      stampEditionCanvas(c, edition);
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=editionFilename('pack-stickers.png', edition);document.body.appendChild(a);a.click();a.remove();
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
