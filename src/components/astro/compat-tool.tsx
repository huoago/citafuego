'use client';
import { useState } from 'react';
import { ZODIAC_NAMES, zodiacCompatibility, CHINESE_ZODIAC_NAMES, chineseZodiacCompatibility } from '@/lib/astro/compatibility';

export function CompatibilityTool(){
  const [a,setA]=useState('');const [b,setB]=useState('');
  const [ca,setCa]=useState('');const [cb,setCb]=useState('');
  const [out,setOut]=useState<{score:number;text:string;note?:string}|null>(null);
  const [cout,setCout]=useState<{score:number;text:string}|null>(null);
  function calc(){ if(a&&b)setOut(zodiacCompatibility(a,b)); }
  function calcC(){ if(ca&&cb)setCout(chineseZodiacCompatibility(ca,cb)); }
  return <div className="giftPanel">
    <h3>Compatibilidad de signos (occidental)</h3>
    <div className="giftRow2">
      <label>Signo 1<select value={a} onChange={e=>setA(e.target.value)}><option value="">…</option>{ZODIAC_NAMES.map(z=><option key={z} value={z}>{z}</option>)}</select></label>
      <label>Signo 2<select value={b} onChange={e=>setB(e.target.value)}><option value="">…</option>{ZODIAC_NAMES.map(z=><option key={z} value={z}>{z}</option>)}</select></label>
    </div>
    <button className="ctaButton" onClick={calc}>Calcular compatibilidad</button>
    {out?<div className="giftSecretCard"><h2>{out.score}/100</h2><p>{out.text}</p><p className="giftHint">{out.note}</p></div>:null}
    <h3>Compatibilidad de signo chino (生肖)</h3>
    <div className="giftRow2">
      <label>Signo 1<select value={ca} onChange={e=>setCa(e.target.value)}><option value="">…</option>{CHINESE_ZODIAC_NAMES.map(z=><option key={z} value={z}>{z}</option>)}</select></label>
      <label>Signo 2<select value={cb} onChange={e=>setCb(e.target.value)}><option value="">…</option>{CHINESE_ZODIAC_NAMES.map(z=><option key={z} value={z}>{z}</option>)}</select></label>
    </div>
    <button className="ctaButton" onClick={calcC}>Calcular compatibilidad china</button>
    {cout?<div className="giftSecretCard"><h2>{cout.score}/100</h2><p>{cout.text}</p><p className="giftHint">Basado en grupos tradicionales (三合/六合). Entretenimiento cultural.</p></div>:null}
  </div>;
}
