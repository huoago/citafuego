'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

type Mode = 'text' | 'whatsapp' | 'wifi';
const escapeWifi = (value: string) => value.replace(/[\\;,":]/g, '\\$&');

export function QrGenerator(){
  const [mode,setMode]=useState<Mode>('text');
  const [text,setText]=useState('');
  const [phone,setPhone]=useState('');
  const [network,setNetwork]=useState('');
  const [password,setPassword]=useState('');
  const [encryption,setEncryption]=useState('WPA');
  const [hidden,setHidden]=useState(false);
  const [size,setSize]=useState(600);
  const [image,setImage]=useState<{ content:string; size:number; url:string }>();
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const digits=phone.replace(/[ +()-]/g,'');
  const content=mode==='text' ? text.trim()
    : mode==='whatsapp' ? (/^[1-9]\d{6,14}$/.test(digits) ? 'https://wa.me/'+digits : '')
    : network && (encryption==='nopass' || password)
      ? `WIFI:T:${encryption};S:${escapeWifi(network)};${encryption==='nopass' ? '' : 'P:'+escapeWifi(password)+';'}H:${hidden?'true':'false'};;` : '';
  const active=image?.content===content && image.size===size ? image.url : '';

  useEffect(()=>{
    if(!content)return;
    let cancelled=false;
    QRCode.toDataURL(content,{margin:4,width:size,errorCorrectionLevel:'M'}).then(url=>{
      if(!cancelled){setImage({content,size,url});setError('');}
    }).catch(()=>{
      if(!cancelled){setError('Reduce el contenido para generar el QR.');}
    });
    return ()=>{cancelled=true;};
  },[content,size]);

  function download(){
    if(!active)return;
    const a=document.createElement('a');
    a.href=active;
    a.download='qr-citafuego.png';
    a.click();
    setNotice('QR descargado.');
  }

  return <section className="giftPanel" onChange={()=>{setNotice('');setError('');}}>
    <label>Tipo de código<select value={mode} onChange={event=>setMode(event.target.value as Mode)}>
      <option value="text">Enlace o texto</option><option value="whatsapp">WhatsApp</option><option value="wifi">Wi-Fi</option>
    </select></label>
    {mode==='text' && <label>Contenido del QR (URL, texto, WhatsApp, Wi-Fi)<textarea rows={3} maxLength={2300}
      value={text} onChange={event=>setText(event.target.value)} placeholder="https://citafuego.com"/></label>}
    {mode==='whatsapp' && <label>Número de WhatsApp con código de país<input type="tel" maxLength={24}
      value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+51 987 654 321"/></label>}
    {mode==='wifi' && <>
      <label>Nombre de la red<input value={network} maxLength={64} onChange={event=>setNetwork(event.target.value)}/></label>
      <label>Seguridad Wi-Fi<select value={encryption} onChange={event=>setEncryption(event.target.value)}>
        <option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">Red abierta</option>
      </select></label>
      {encryption!=='nopass' && <label>Contraseña<input type="password" value={password} maxLength={100}
        onChange={event=>setPassword(event.target.value)}/></label>}
      <label><input type="checkbox" checked={hidden} onChange={event=>setHidden(event.target.checked)}/> Red oculta</label>
      <p className="giftHint">Quien escanee el código podrá acceder a los datos de la red.</p>
    </>}
    <div className="giftRow2">
      <label>Tamaño<select value={size} onChange={event=>setSize(Number(event.target.value))}>
        <option value={300}>300 px</option><option value={600}>600 px</option><option value={1024}>1024 px</option>
      </select></label>
      <button type="button" className="ctaButton" onClick={download} disabled={!active}>Descargar PNG</button>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {active && <div className="giftRuletaWrap"><img src={active} alt="QR generado" width={Math.min(size,300)}/></div>}
    {content && error && <p className="giftHint" role="alert">{error}</p>}
    {notice && <p className="giftHint" role="status">{notice}</p>}
    <p className="giftHint">El QR se genera en tu navegador y no se envía a ningún servidor.</p>
  </section>;
}
