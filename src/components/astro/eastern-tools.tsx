'use client';
import { useState } from 'react';
import { WU_XING_ES, WU_XING_ZH, WU_XING_SHENG, WU_XING_KE, wuxingRelation, BAGUA_XIAN_TIAN, BAGUA_HOU_TIAN, YIN_YANG } from '@/lib/astro/wuxing';
import { tossSixLines, trigramsFromLines } from '@/lib/astro/iching';

export function FiveElements(){
  const [a,setA]=useState('');const [b,setB]=useState('');
  const [out,setOut]=useState('');
  return <div className="giftPanel">
    <h3>Cinco elementos (五行)</h3>
    <p className="giftHint">Ciclo generativo (相生): {WU_XING_SHENG.map(([x,y])=>`${x}→${y}`).join(' · ')}</p>
    <p className="giftHint">Ciclo de control (相克): {WU_XING_KE.map(([x,y])=>`${x}→${y}`).join(' · ')}</p>
    <div className="giftRow2">
      <label>Elemento 1<select value={a} onChange={e=>setA(e.target.value)}><option value="">…</option>{WU_XING_ES.map((x,i)=><option key={x} value={x}>{WU_XING_ZH[i]} {x}</option>)}</select></label>
      <label>Elemento 2<select value={b} onChange={e=>setB(e.target.value)}><option value="">…</option>{WU_XING_ES.map((x,i)=><option key={x} value={x}>{WU_XING_ZH[i]} {x}</option>)}</select></label>
    </div>
    <button className="ctaButton" onClick={()=>{if(a&&b)setOut(wuxingRelation(a,b));}}>Ver relación</button>
    {out?<div className="giftSecretCard"><h2>{out}</h2></div>:null}
    <h3>Yin y Yang (阴阳)</h3>
    <p>☯ {YIN_YANG.yin.zh} Yin: {YIN_YANG.yin.traits}. {YIN_YANG.yang.zh} Yang: {YIN_YANG.yang.traits}.</p>
    <h3>Bagua del Cielo Anterior (先天八卦)</h3>
    <div className="giftStickerRow">{BAGUA_XIAN_TIAN.map(t=><span key={t.name} className="giftParticipantChip">{t.symbol} {t.name} {t.zh} · {t.nature}</span>)}</div>
    <h3>Bagua del Cielo Posterior (后天八卦)</h3>
    <div className="giftStickerRow">{BAGUA_HOU_TIAN.map(t=><span key={t.name} className="giftParticipantChip">{t.symbol} {t.name} {t.zh} · {t.direction}</span>)}</div>
    <p className="giftHint">Contenido cultural tradicional (dominio público). No es asesoría de diseño ni ingeniería.</p>
  </div>;
}

export function IChingToss(){
  const [toss,setToss]=useState<ReturnType<typeof tossSixLines>|null>(null);
  const [history,setHistory]=useState<string[]>([]);
  function draw(){
    const t=tossSixLines();
    setToss(t);
    const base=trigramsFromLines(t.base);const chg=trigramsFromLines(t.changed);
    setHistory(h=>[...h,`${base.lower.symbol}${base.upper.symbol} → ${chg.lower.symbol}${chg.upper.symbol} (${t.moving} líneas móviles)`]);
  }
  return <div className="giftPanel">
    <button className="ctaButton" onClick={draw}>Lanzar las 3 monedas (6 veces)</button>
    {toss?<div>
      <div className="giftStickerRow">{toss.lines.map((l,i)=><span key={i} className="giftParticipantChip">{l===6?'⚋ 6':l===7?'⚊ 7':l===8?'⚋ 8':'⚊ 9'}</span>)}</div>
      {(()=>{const base=trigramsFromLines(toss.base);const chg=trigramsFromLines(toss.changed);return <div className="giftSecretCard">
        <h2>{base.lower.symbol}{base.upper.symbol} → {chg.lower.symbol}{chg.upper.symbol}</h2>
        <p>本卦: {base.lower.name} ({base.lower.zh}) sobre {base.upper.name} ({base.upper.zh})</p>
        <p>变卦: {chg.lower.name} ({chg.lower.zh}) sobre {chg.upper.name} ({chg.upper.zh}) · {toss.moving} línea(s) móvil(es)</p>
      </div>;})()}
    </div>:<p className="giftHint">Método de las tres monedas: cada línea se forma con 3 lanzamientos (caras/sellos). 6=老阴, 7=少阳, 8=少阴, 9=老阳. Las líneas 6 y 9 cambian para formar la 变卦.</p>}
    {history.length?<div className="giftStickerRow">{history.map((h,i)=><span key={i} className="giftParticipantChip">{h}</span>)}</div>:null}
    <p className="giftHint">El cálculo de 本卦/变卦 es correcto según el método tradicional. Entretenimiento y reflexión cultural; no predice el futuro.</p>
  </div>;
}
