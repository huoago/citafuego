'use client';
import { useState } from 'react';
import { ART_FONTS, SPECIAL_SYMBOLS, randomNickname, BABY_NAMES, PET_NAMES } from '@/lib/apps/text-engine';

function Copy({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  async function copy() { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); } catch {} }
  return <button className="ghostButton" onClick={copy}>{ok ? '¡Copiado!' : 'Copiar'}</button>;
}

export function ArtText(){
  const [text,setText]=useState('');
  return <div className="giftPanel">
    <label>Tu texto<input value={text} onChange={e=>setText(e.target.value)} placeholder="Hola"/></label>
    {text.trim() ? ART_FONTS.map((f) => <div key={f.name} className="giftPanel"><strong>{f.name}</strong><div className="giftSecretCard" style={{fontSize:28}}>{f.map(text)}</div><Copy text={f.map(text)} /></div>) : null}
    <h3>Símbolos especiales</h3>
    {SPECIAL_SYMBOLS.map((s) => <div key={s.cat} className="giftPanel"><strong>{s.cat}</strong><p className="giftHint" style={{fontSize:22}}>{s.chars}</p><Copy text={s.chars} /></div>)}
    <p className="giftHint">Algunos caracteres pueden no mostrarse en ciertos dispositivos o plataformas.</p>
  </div>;
}

export function NicknameGenerator(){
  const [nick,setNick]=useState('');
  return <div className="giftPanel">
    <button className="ctaButton" onClick={()=>setNick(randomNickname())}>Generar nickname</button>
    {nick?<div className="giftSecretCard"><h2>{nick}</h2><Copy text={nick} /></div>:null}
    <h3>Nombres para bebés</h3>
    <div className="giftStickerRow">{BABY_NAMES.map((n)=><span key={n.name} className="giftParticipantChip" title={`${n.origin}: ${n.meaning}`}>{n.name}</span>)}</div>
    <h3>Nombres para mascotas</h3>
    <div className="giftStickerRow">{PET_NAMES.map((n)=><span key={n.name} className="giftParticipantChip" title={n.for}>{n.name}</span>)}</div>
    <p className="giftHint">Los significados y orígenes están verificados de fuentes comunes de nombres; no es un registro civil.</p>
  </div>;
}
