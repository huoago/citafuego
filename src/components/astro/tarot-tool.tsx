'use client';
import { useState } from 'react';
import { TAROT_DECK } from '@/lib/astro/tarot-data';
import { pickN } from '@/lib/tools/engine';

type Draw = { card: typeof TAROT_DECK[number]; reversed: boolean };

export function LoveTarot(){
  const [draw,setDraw]=useState<Draw[]|null>(null);
  const [revealed,setRevealed]=useState(false);
  const [muted,setMuted]=useState(false);

  function draw3(){
    const cards = pickN(TAROT_DECK, 3).map((card) => ({ card, reversed: Math.random() < 0.5 }));
    setDraw(cards); setRevealed(false);
  }

  return <div className="giftPanel">
    <button className="ctaButton" onClick={draw3}>Sacar 3 cartas del amor</button>
    <button className="ghostButton" onClick={()=>setMuted(m=>!m)}>{muted?'🔇':'🔊'}</button>
    {draw?<div>
      <div className="giftStickerRow">{draw.map((d,i)=><button key={i} className={revealed?'giftParticipantChip':'giftTemplateCard'} onClick={()=>{setRevealed(true);}} style={{minWidth:120}}>
        {revealed?`${d.card.name}${d.reversed?' (invertida)':''}`:`Carta ${i+1} 🂠`}
      </button>)}</div>
      {revealed?<div>
        {draw.map((d,i)=><div key={i} className="giftPanel"><strong>{i+1}. {d.card.name}</strong> {d.reversed?'· invertida':''}<p>{d.reversed?d.card.rev:d.card.up}</p></div>)}
        <p className="giftHint">Tirada de 3 cartas: pasado, presente y consejo. Entretenimiento y autorreflexión; no sustituye decisiones médicas, legales o financieras.</p>
      </div>:<p className="giftHint">Toca cada carta para revelarla.</p>}
    </div>:<p className="giftHint">El mazo tiene las 78 cartas (22 mayores + 56 menores). No se repite carta dentro de una tirada.</p>}
  </div>;
}
