'use client';
import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';
import { useState } from 'react';
import { selectLocalPhotos, shopPhotoTypes } from '@/lib/shop/personal-photos';

export function PhotoCollage(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<File[]>([]);
  function onPhotos(files: FileList | null) {
    try { setPhotos(selectLocalPhotos(files, 9)); setNotice(''); }
    catch (error) { setPhotos([]); setNotice((error as Error).message); }
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      if(photos.length<2){setNotice('Sube al menos 2 fotos.');setBusy(false);return;}
      const W=1080,H=1080;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');if(!ctx)throw new Error('canvas');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
      const cols=Math.ceil(Math.sqrt(photos.length));const rows=Math.ceil(photos.length/cols);
      const cw=W/cols,ch=(H-(edition ? 44 : 0))/rows;
      for(let i=0;i<photos.length;i++){
        const photo=await createImageBitmap(photos[i]);
        try {
          const x=(i%cols)*cw,y=Math.floor(i/cols)*ch;
          const scale=Math.min((cw-14)/photo.width,(ch-14)/photo.height);
          const width=photo.width*scale,height=photo.height*scale;
          ctx.drawImage(photo,x+(cw-width)/2,y+(ch-height)/2,width,height);
        } finally { photo.close(); }
      }
      stampEditionCanvas(c, edition);
      const blob=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('blob');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=editionFilename('collage-fotos.png', edition);document.body.appendChild(a);a.click();a.remove();
      setNotice('Collage descargado (PNG 1080×1080).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Fotos (hasta 9)<input type="file" accept={shopPhotoTypes} multiple onChange={e=>onPhotos(e.target.files)}/></label>
    <p className="giftHint">{photos.length} fotos.</p>
    <button className="ctaButton" disabled={busy || photos.length < 2} onClick={dl}>{busy?'Generando…':'Descargar collage PNG'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador.</p>
  </div>;
}
