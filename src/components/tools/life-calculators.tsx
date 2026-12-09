'use client';
import { useState } from 'react';
import { age, anniversary } from '@/lib/tools/engine';

export function AgeCalculator(){
  const [birth,setBirth]=useState('');
  const [out,setOut]=useState('');
  function calc(){
    if(!birth){setOut('');return;}
    const d=new Date(birth+'T00:00:00');
    if(Number.isNaN(d.getTime())||d>new Date()){setOut('Elige una fecha válida que ya haya pasado o sea hoy.');return;}
    const r=age(d);
    setOut(`Tienes ${r.years} años. Faltan ${r.daysToNext} días para tu próximo cumpleaños.`);
  }
  return <div className="giftPanel">
    <label>Fecha de nacimiento<input type="date" value={birth} onChange={e=>{setBirth(e.target.value);setOut('');}}/></label>
    <button className="ctaButton" onClick={calc}>Calcular edad</button>
    {out?<div className="giftSecretCard"><h2>{out}</h2></div>:null}
    <p className="giftHint">Cálculo local. El 29 de febrero se cuenta el 28 en los años no bisiestos.</p>
  </div>;
}

export function AnniversaryCalculator(){
  const [rel,setRel]=useState('');
  const [out,setOut]=useState('');
  function calc(){
    if(!rel){setOut('');return;}
    const d=new Date(rel+'T00:00:00');
    if(Number.isNaN(d.getTime())||d>new Date()){setOut('Elige una fecha válida que ya haya pasado o sea hoy.');return;}
    const r=anniversary(d);
    setOut(`Llevan ${r.totalDays} días juntos. Próximo aniversario en ${r.daysToNext} días (${r.nextDate.toLocaleDateString('es-PE')}).`);
  }
  return <div className="giftPanel">
    <label>Fecha en que empezaron (o se conocieron)<input type="date" value={rel} onChange={e=>{setRel(e.target.value);setOut('');}}/></label>
    <button className="ctaButton" onClick={calc}>Calcular aniversario</button>
    {out?<div className="giftSecretCard"><h2>{out}</h2></div>:null}
    <p className="giftHint">Cálculo local por fecha calendario. El 29 de febrero se cuenta el 28 en los años no bisiestos.</p>
  </div>;
}
