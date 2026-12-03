'use client';
import { useState } from 'react';
import { TRUTHS, DARES } from '@/lib/tools/party-questions';
import { pick } from '@/lib/tools/engine';

export function TruthOrDare(){
  const [mode,setMode]=useState<'truth'|'dare'>('truth');
  const [current,setCurrent]=useState('');
  const [history,setHistory]=useState<string[]>([]);
  function draw(){
    const q = mode==='truth'?pick(TRUTHS):pick(DARES);
    setCurrent(q);setHistory(h=>[...h,q]);
  }
  return <div className="giftPanel">
    <div className="giftShareBar">
      <button className={`giftShareBtn ${mode==='truth'?'selected':''}`} onClick={()=>{setMode('truth');setCurrent('');}}>Verdad</button>
      <button className={`giftShareBtn ${mode==='dare'?'selected':''}`} onClick={()=>{setMode('dare');setCurrent('');}}>Reto</button>
      <button className="ctaButton" onClick={draw}>Sacar {mode==='truth'?'verdad':'reto'}</button>
    </div>
    {current?<div className="giftSecretCard"><h2>{current}</h2></div>:null}
    <p className="giftHint">{TRUTHS.length} verdades · {DARES.length} retos · {history.length} usados. Todo apto para toda la familia: sin retos peligrosos ni invasivos.</p>
  </div>;
}

export function LunchPicker(){
  const [text,setText]=useState('');
  const [result,setResult]=useState('');
  const [spin,setSpin]=useState(false);
  function pickLunch(){
    const opts=text.split(/\r?\n|,|;/).map(s=>s.trim()).filter(Boolean);
    if(opts.length<2){setResult('Añade al menos 2 opciones.');return;}
    setSpin(true);setResult('');
    setTimeout(()=>{setResult(pick(opts));setSpin(false);},900);
  }
  return <div className="giftPanel">
    <label>Opciones (una por línea)<textarea rows={5} value={text} onChange={e=>setText(e.target.value)} placeholder={'Pizza\nCeviche\nHamburguesa\nEnsalada'}/></label>
    <button className="ctaButton" onClick={pickLunch} disabled={spin}>{spin?'Eligiendo…':'¿Qué comemos hoy?'}</button>
    {result?<div className="giftSecretCard"><h2>🍽️ {result}</h2></div>:null}
    <p className="giftHint">Elige al azar con Web Crypto. Solo sugerencia; la decisión final es tuya.</p>
  </div>;
}
