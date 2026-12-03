'use client';
import { useState } from 'react';
import { ZODIAC, zodiacFromDate, chineseZodiac, lifePathNumber, nameNumber } from '@/lib/tools/engine';

const THEMES: readonly string[] = [
  'Enfócate en una meta pequeña y alcanzable hoy.',
  'Escucha antes de responder; una conversación abre una puerta.',
  'Hoy es buen día para ordenar tus ideas y tu espacio.',
  'Da un paso valiente, aunque sea pequeño.',
  'Agradece a alguien que te ha apoyado.',
  'Confía en tu intuición para una decisión pendiente.',
  'Descansa y recarga: el descanso también es avance.',
];
const LOVE: readonly string[] = [
  'Una charla sincera fortalece tu vínculo.',
  'Un gesto simple dice más que muchas palabras.',
  'Hoy prioriza escuchar a quien quieres.',
  'Dedica tiempo de calidad sin distracciones.',
  'Expresa lo que sientes con claridad.',
];
function dailyTheme(sign: string, dayOfYear: number, pool: readonly string[]): string {
  const idx = (dayOfYear + sign.length) % pool.length;
  return pool[idx];
}

export function HoroscopeToday(){
  const [birth,setBirth]=useState('');
  const [out,setOut]=useState<{z:typeof ZODIAC[number];theme:string;love:string}|null>(null);
  function calc(){
    if(!birth){setOut(null);return;}
    const d=new Date(birth+'T00:00:00');
    if(Number.isNaN(d.getTime())){setOut(null);return;}
    const z=zodiacFromDate(d.getMonth()+1,d.getDate());
    const now=new Date();
    const doy=Math.floor((now.getTime()-new Date(now.getFullYear(),0,0).getTime())/86400000);
    setOut({z,theme:dailyTheme(z.name,doy,THEMES),love:dailyTheme(z.name,doy,LOVE)});
  }
  return <div className="giftPanel">
    <label>Tu fecha de nacimiento<input type="date" value={birth} onChange={e=>{setBirth(e.target.value);setOut(null);}}/></label>
    <button className="ctaButton" onClick={calc}>Ver mi signo y mensaje de hoy</button>
    {out?<div className="giftSecretCard">
      <h2>{out.z.emoji} {out.z.name}</h2>
      <p>Elemento: {out.z.element}</p>
      <p><strong>Hoy:</strong> {out.theme}</p>
      <p><strong>Amor:</strong> {out.love}</p>
    </div>:null}
    <p className="giftHint">Contenido de entretenimiento y autorreflexión; no es predicción científica. Mismo signo y fecha = mismo mensaje (determinista).</p>
  </div>;
}

export function Numerology(){
  const [birth,setBirth]=useState('');
  const [name,setName]=useState('');
  const [out,setOut]=useState('');
  function calc(){
    if(!birth){setOut('');return;}
    const d=new Date(birth+'T00:00:00');
    if(Number.isNaN(d.getTime())){setOut('Fecha no válida.');return;}
    const lp=lifePathNumber(d);
    const nn=name.trim()?nameNumber(name):null;
    setOut(`Número de vida: ${lp}${nn!=null?` · Número del nombre: ${nn}`:''}${lp===11?' (número maestro)':lp===22?' (número maestro)':''}. Calculado con la reducción numerológica tradicional (1-9, maestros 11/22/33).`);
  }
  return <div className="giftPanel">
    <label>Fecha de nacimiento<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label>
    <label>Nombre (opcional)<input value={name} onChange={e=>setName(e.target.value)} placeholder="Ana"/></label>
    <button className="ctaButton" onClick={calc}>Calcular numerología</button>
    {out?<div className="giftSecretCard"><h2>{out}</h2></div>:null}
    <p className="giftHint">Entretenimiento cultural; el resultado no es una medición psicológica ni científica.</p>
  </div>;
}

export function ChineseZodiacLookup(){
  const [year,setYear]=useState('');
  const [out,setOut]=useState('');
  function calc(){
    const y=Number(year);
    if(!y||y<1900||y>2100){setOut('Ingresa un año entre 1900 y 2100.');return;}
    setOut(`${y}: ${chineseZodiac(y)} (según el año del calendario chino; el límite exacto es el Año Nuevo Lunar).`);
  }
  return <div className="giftPanel">
    <label>Año de nacimiento<input type="number" value={year} onChange={e=>setYear(e.target.value)} placeholder="1990"/></label>
    <button className="ctaButton" onClick={calc}>Ver mi signo chino</button>
    {out?<div className="giftSecretCard"><h2>{out}</h2></div>:null}
    <p className="giftHint">El año gregoriano es una aproximación; el límite real es el Año Nuevo Lunar.</p>
  </div>;
}
