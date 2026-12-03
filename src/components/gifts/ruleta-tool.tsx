'use client';
import {ResultEmailDraft} from '@/components/gifts/result-email-draft';
import {useState} from 'react';
import Link from 'next/link';

const COLORS=['#b91c1c','#f59e0b','#16a34a','#2563eb','#7c3aed','#db2777','#0891b2','#ca8a04'];

function pickCrypto(arr:string[]):string{
  const buf=new Uint32Array(1);
  crypto.getRandomValues(buf);
  return arr[buf[0]%arr.length];
}

export function RuletaTool(){
  const [names,setNames]=useState<string[]>([]);
  const [text,setText]=useState('');
  const [pool,setPool]=useState<string[]>([]);
  const [history,setHistory]=useState<string[]>([]);
  const [result,setResult]=useState<string|null>(null);
  const [spinning,setSpinning]=useState(false);
  const [rotation,setRotation]=useState(0);
  const [muted,setMuted]=useState(false);

  function load(){
    const list=text.split(/\r?\n|,|;/).map(s=>s.trim()).filter(Boolean);
    setNames(list);setPool(list);setHistory([]);setResult(null);
  }
  function spin(){
    if(!pool.length||spinning)return;
    // 1. compute the true random result first
    const winner=pickCrypto(pool);
    // 2. then animate to it
    const spins=5+Math.floor(Math.random()*3);
    const base=rotation;
    setRotation(base+spins*360);
    setSpinning(true);
    setResult(null);
    setTimeout(()=>{
      setResult(winner);
      setHistory(h=>[...h,winner]);
      setPool(p=>p.filter(x=>x!==winner));
      setSpinning(false);
      if(!muted){try{const ctx=new AudioContext();const o=ctx.createOscillator();o.frequency.value=880;o.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.08);}catch{}}
    },1800);
  }
  const angle=360/Math.max(pool.length,1);

  return <div className="giftPanel">
    <label>Nombres (uno por línea)<textarea rows={4} value={text} onChange={e=>setText(e.target.value)} placeholder={'María\nJuan\nRosa'}/></label>
    <button className="ctaButton" onClick={load}>Cargar nombres</button>
    {names.length>0?<div className="giftRuletaWrap">
      <svg viewBox="0 0 300 300" className="giftRuleta" style={{transform:`rotate(${rotation}deg)`,transition:'transform 1.8s cubic-bezier(.15,.8,.3,1)'}}>
        {names.map((n,i)=>{
          const a0=i*angle, a1=(i+1)*angle;
          const large=a1-a0>180?1:0;
          const x0=150+130*Math.cos((a0-90)*Math.PI/180);
          const y0=150+130*Math.sin((a0-90)*Math.PI/180);
          const x1=150+130*Math.cos((a1-90)*Math.PI/180);
          const y1=150+130*Math.sin((a1-90)*Math.PI/180);
          return <path key={i} d={`M150 150 L${x0} ${y0} A130 130 0 ${large} 1 ${x1} ${y1} Z`} fill={COLORS[i%COLORS.length]} stroke="#fff" strokeWidth="1.5"/>;
        })}
        <circle cx="150" cy="150" r="26" fill="#fff" stroke="#7f1d1d" strokeWidth="3"/>
      </svg>
      <div className="giftRuletaPointer">▼</div>
    </div>:null}
    <div className="marketingActions">
      <button className="ctaButton" disabled={spinning||!pool.length} onClick={spin}>{spinning?'Girando…':'Girar ruleta'}</button>
      <button className="ghostButton" onClick={()=>setMuted(m=>!m)}>{muted?'🔇 Silenciado':'🔊 Sonido'}</button>
    </div>
    {result?<div className="giftSecretCard"><h2>🎯 {result}</h2></div>:null}
    {result && <ResultEmailDraft subject="Resultado de la ruleta · CitaFuego Gifts" body={result}/>}
    <p className="giftHint">{pool.length} disponibles · {history.length} sorteados</p>
    {history.length>0?<div className="giftStickerRow">{history.map((h,i)=><span key={i} className="giftParticipantChip">{h}</span>)}</div>:null}
    <p><Link href="/gifts/sorteador-de-nombres">Sorteador de nombres</Link> · <Link href="/gifts/amigo-secreto">Amigo Secreto</Link></p>
  </div>;
}
