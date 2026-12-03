'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

type Op = 'compress' | 'resize' | 'convert' | 'pdf';

export function ImageTools(){
  const [file,setFile]=useState<File|null>(null);
  const [op,setOp]=useState<Op>('compress');
  const [quality,setQuality]=useState(70);
  const [w,setW]=useState(0);
  const [h,setH]=useState(0);
  const [format,setFormat]=useState<'image/jpeg'|'image/png'|'image/webp'>('image/jpeg');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [result,setResult]=useState<{url:string;name:string;size:number;orig:number}|null>(null);

  function onFile(f:File){setFile(f);setResult(null);setNotice('');}

  async function loadImage(f:File):Promise<HTMLImageElement>{
    const url=URL.createObjectURL(f);
    return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('img'));im.src=url;});
  }

  async function run(){
    if(!file)return;
    setBusy(true);setNotice('');setResult(null);
    try{
      const im=await loadImage(file);
      const canvas=document.createElement('canvas');
      let targetW=im.naturalWidth,targetH=im.naturalHeight;
      if(op==='resize'&&w>0&&h>0){targetW=w;targetH=h;}
      else if(op==='resize'&&w>0){targetW=w;targetH=Math.round(im.naturalHeight*w/im.naturalWidth);}
      else if(op==='resize'&&h>0){targetH=h;targetW=Math.round(im.naturalWidth*h/im.naturalHeight);}
      // compress: cap max dimension to 1600
      if(op==='compress'){const max=1600;if(targetW>max||targetH>max){const s=Math.min(max/targetW,max/targetH);targetW=Math.round(targetW*s);targetH=Math.round(targetH*s);}}
      canvas.width=targetW;canvas.height=targetH;
      const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');
      if(format==='image/png'){ctx.fillStyle='#fff';ctx.fillRect(0,0,targetW,targetH);}
      ctx.drawImage(im,0,0,targetW,targetH);

      if(op==='pdf'){
        const doc=new jsPDF({unit:'px',format:[targetW,targetH],hotfixes:['px_scaling']});
        doc.addImage(canvas.toDataURL('image/jpeg',0.9),'JPEG',0,0,targetW,targetH);
        const blob=doc.output('blob');
        const url=URL.createObjectURL(blob);
        setResult({url,name:`${file.name.replace(/\.[^.]+$/,'')}.pdf`,size:blob.size,orig:file.size});
        setNotice('PDF generado. Ten en cuenta que el Canvas elimina los metadatos EXIF originales.');
      } else {
        const mime = op==='convert'?format : file.type==='image/png'?'image/png':'image/jpeg';
        const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,mime,(op==='compress'||format==='image/jpeg')?quality/100:undefined));
        if(!blob)throw new Error('blob');
        const ext = mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
        setResult({url:URL.createObjectURL(blob),name:`${file.name.replace(/\.[^.]+$/,'')}-editado.${ext}`,size:blob.size,orig:file.size});
        setNotice('Imagen procesada. Re-encodar con Canvas elimina los metadatos EXIF (privacidad).');
      }
    }catch(e){setNotice('Error al procesar: '+String((e as Error).message));}
    finally{setBusy(false);}
  }

  return <div className="giftPanel">
    <label>Imagen<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)onFile(f);}}/></label>
    <div className="giftShareBar">
      {(['compress','resize','convert','pdf'] as Op[]).map(o=><button key={o} className={`giftShareBtn ${op===o?'selected':''}`} onClick={()=>setOp(o)}>{o==='compress'?'Comprimir':o==='resize'?'Redimensionar':o==='convert'?'Convertir':'A PDF'}</button>)}
    </div>
    {op==='compress'?<label>Calidad ({quality}%)<input type="range" min={10} max={100} value={quality} onChange={e=>setQuality(Number(e.target.value))}/></label>:null}
    {op==='resize'?<div className="giftRow2"><label>Ancho (px)<input type="number" min={0} value={w} onChange={e=>setW(Number(e.target.value))}/></label><label>Alto (px)<input type="number" min={0} value={h} onChange={e=>setH(Number(e.target.value))}/></label></div>:null}
    {op==='convert'?<label>Formato<select value={format} onChange={e=>setFormat(e.target.value as 'image/jpeg'|'image/png'|'image/webp')}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>:null}
    <button className="ctaButton" disabled={!file||busy} onClick={run}>{busy?'Procesando…':'Procesar imagen'}</button>
    {file?<p className="giftHint">Original: {(file.size/1024).toFixed(1)} KB</p>:null}
    {result?<div className="giftPanel">
      <p className="giftHint">Resultado: {(result.size/1024).toFixed(1)} KB {result.orig?`(de ${(result.orig/1024).toFixed(1)} KB)` : ''}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {result.name.endsWith('.pdf')?null:<img src={result.url} alt="resultado" style={{maxWidth:300,borderRadius:12}}/>}
      <a className="ctaButton" href={result.url} download={result.name}>Descargar</a>
    </div>:null}
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Todo se procesa en tu navegador; tus fotos no se suben a ningún servidor. Límite orientativo: imágenes muy grandes pueden ser lentas.</p>
  </div>;
}
