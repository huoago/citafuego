'use client';
import { useState } from 'react';

const EMBEDS = [
  ['Generador de QR', '/tools/generador-qr'],
  ['Generador de equipos', '/tools/generador-de-equipos'],
  ['Moneda y dados', '/tools/aleatorio'],
  ['¿Qué comemos?', '/tools/que-comer-hoy'],
  ['Verdad o reto', '/tools/verdad-o-reto'],
  ['Pósters', '/tools/poster'],
  ['Horóscopo de hoy', '/astro/horoscopo-hoy'],
  ['Tarot del amor', '/astro/tarot-del-amor'],
] as const;

export function EmbedPage(){
  const [copied,setCopied]=useState('');
  function code(path:string){return `<iframe src="https://citafuego.com${path}" width="100%" height="600" style="border:0;border-radius:12px" loading="lazy" title="CitaFuego"></iframe>`;}
  async function copy(path:string){try{await navigator.clipboard.writeText(code(path));setCopied(path);}catch{setCopied('');}}
  return <div className="giftPanel">
    <p>Incrusta estas herramientas gratis en tu web. Se cargan en el navegador del visitante y muestran el enlace de CitaFuego.</p>
    {EMBEDS.map(([name,path])=><div key={path} className="giftPanel">
      <strong>{name}</strong>
      <pre className="adminCode">{code(path)}</pre>
      <button className="ghostButton" onClick={()=>copy(path)}>{copied===path?'¡Copiado!':'Copiar código'}</button>
    </div>)}
    <p className="giftHint">Las herramientas embebidas son gratuitas y no requieren registro. Conserva el enlace visible a CitaFuego.</p>
  </div>;
}
