'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrGenerator(){
  const [text,setText]=useState('');
  const [size,setSize]=useState(600);
  const [url,setUrl]=useState('');
  const [notice,setNotice]=useState('');

  useEffect(()=>{
    const t=text.trim();
    if(!t)return;
    let cancelled=false;
    QRCode.toDataURL(t,{margin:2,width:size,errorCorrectionLevel:'M'})
      .then(u=>{if(!cancelled)setUrl(u)})
      .catch(()=>{if(!cancelled)setNotice('No se pudo generar el QR.');});
    return ()=>{cancelled=true;};
  },[text,size]);

  function onChange(v:string){setText(v);if(!v.trim())setUrl('');}

  function download(){
    if(!url)return;
    const a=document.createElement('a');a.href=url;a.download='qr-citafuego.png';
    document.body.appendChild(a);a.click();a.remove();
    setNotice('QR descargado. Su duración depende de que el contenido siga existiendo.');
  }

  return <div className="giftPanel">
    <label>Contenido del QR (URL, texto, WhatsApp, Wi-Fi)<textarea rows={3} value={text} onChange={e=>onChange(e.target.value)} placeholder={'https://citafuego.com'}/></label>
    <div className="giftRow2">
      <label>Tamaño<select value={size} onChange={e=>setSize(Number(e.target.value))}><option value={300}>300</option><option value={600}>600</option><option value={1024}>1024</option></select></label>
      <button className="ctaButton" onClick={download} disabled={!url}>Descargar PNG</button>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {url?<div className="giftRuletaWrap"><img src={url} alt="QR generado" width={Math.min(size,300)}/></div>:null}
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">El QR se genera en tu navegador y no se envía a ningún servidor. No caduca por sí mismo.</p>
  </div>;
}
