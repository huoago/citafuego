'use client';
import { useState } from 'react';
import { cryptoIndex, shuffle } from '@/lib/tools/engine';

export function RandomGenerators(){
  const [coin,setCoin]=useState('');
  const [dice,setDice]=useState('');
  const [num,setNum]=useState('');
  const [a,setA]=useState(1);const [b,setB]=useState(100);
  const [orderText,setOrderText]=useState('');const [order,setOrder]=useState('');

  function flip(){setCoin(cryptoIndex(2)===0?'Cara':'Sello');}
  function roll(sides:number){setDice(String(1+cryptoIndex(sides)));}
  function rand(){
    const lo=Math.min(a,b), hi=Math.max(a,b);
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || hi-lo+1>2**32) {
      setNum('Usa números enteros y un intervalo de hasta 4 294 967 296 valores.');
      return;
    }
    setNum(String(lo+cryptoIndex(hi-lo+1)));
  }
  function sortOrder(){const items=orderText.split(/\r?\n|,/).map(s=>s.trim()).filter(Boolean);setOrder(shuffle(items).join(' · '));}

  return <div className="giftPanel">
    <h3>Moneda</h3>
    <button className="ctaButton" onClick={flip}>Lanzar moneda</button>
    {coin?<div className="giftSecretCard"><h2>{coin}</h2></div>:null}
    <h3>Dado</h3>
    <div className="giftShareBar">{['D4','D6','D8','D10','D12','D20'].map((d,i)=><button key={d} className="giftShareBtn" onClick={()=>roll([4,6,8,10,12,20][i])}>{d}</button>)}</div>
    {dice?<div className="giftSecretCard"><h2>🎲 {dice}</h2></div>:null}
    <h3>Número aleatorio</h3>
    <div className="giftRow2"><label>Mínimo<input type="number" value={a} onChange={e=>setA(Number(e.target.value))}/></label><label>Máximo<input type="number" value={b} onChange={e=>setB(Number(e.target.value))}/></label></div>
    <button className="ctaButton" onClick={rand}>Generar número</button>
    {num?<div className="giftSecretCard"><h2>{num}</h2></div>:null}
    <h3>Orden aleatorio</h3>
    <label>Elementos (uno por línea)<textarea rows={4} value={orderText} onChange={e=>setOrderText(e.target.value)} placeholder={'Ana\nBruno\nCarla'}/></label>
    <button className="ctaButton" onClick={sortOrder}>Mezclar orden</button>
    {order?<div className="giftSecretCard"><h2>{order}</h2></div>:null}
    <p className="giftHint">Aleatoriedad real con Web Crypto. Solo para juegos, entretenimiento y decisiones normales.</p>
  </div>;
}
