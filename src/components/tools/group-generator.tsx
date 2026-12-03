'use client';
import { useState } from 'react';
import { makeGroups, type GroupResult } from '@/lib/tools/engine';

export function GroupGenerator(){
  const [text,setText]=useState('');
  const [mode,setMode]=useState<'count'|'size'>('count');
  const [value,setValue]=useState(2);
  const [result,setResult]=useState<GroupResult|null>(null);
  const [error,setError]=useState('');

  function run(){
    const names=text.split(/\r?\n|,|;/).map(s=>s.trim()).filter(Boolean);
    const r=makeGroups(names,{mode,value});
    if('error' in r){setError('Añade al menos 2 nombres.');setResult(null);return;}
    setError('');setResult(r);
  }

  return <div className="giftPanel">
    <label>Nombres (uno por línea)<textarea rows={6} value={text} onChange={e=>setText(e.target.value)} placeholder={'Ana\nBruno\nCarla\nDiego\nElena\nFranco'}/></label>
    <div className="giftRow2">
      <label>Agrupar por<select value={mode} onChange={e=>setMode(e.target.value as 'count'|'size')}><option value="count">Número de grupos</option><option value="size">Personas por grupo</option></select></label>
      <label>{mode==='count'?'Grupos':'Por grupo'}<input type="number" min={1} max={50} value={value} onChange={e=>setValue(Math.max(1,Number(e.target.value)||1))}/></label>
    </div>
    <button className="ctaButton" onClick={run}>Generar equipos</button>
    {error?<p className="formError">{error}</p>:null}
    {result?<div>
      {result.groups.map((g,i)=><div key={i} className="giftPanel"><strong>Grupo {i+1}</strong> ({g.length})<div className="giftStickerRow">{g.map((n,j)=><span key={j} className="giftParticipantChip">{n}</span>)}</div></div>)}
      <p className="giftHint">Aleatoriedad real con Web Crypto. Cada ejecución produce una mezcla distinta.</p>
    </div>:null}
  </div>;
}
