'use client';
import { freeAccess } from '@/lib/features/free-access';
import { useState } from 'react';
import { WU_XING_ES, WU_XING_ZH, WU_XING_SHENG, WU_XING_KE, wuxingRelation, BAGUA_XIAN_TIAN, BAGUA_HOU_TIAN, YIN_YANG } from '@/lib/astro/wuxing';
import { tossSixLines, hexagramFor, hexagrams, resolveLines, type Line, type Toss } from '@/lib/astro/iching';
import { ReportResult,usePaidReport } from './report-access';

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

export function IChingToss({order}: {order?:string} = {}) {
  const access=usePaidReport('ASTRO_ICHING_BOOK',order);
  function present(toss: Toss) { setToss(toss); void access.generate({lines:toss.lines.join(',')}); }
  const [toss, setToss] = useState<Toss>();
  const [manual, setManual] = useState<Line[]>([7, 7, 7, 7, 7, 7]);
  const [selected, setSelected] = useState(1);
  const entry = hexagrams[selected - 1];
  const initial = toss ? hexagramFor(toss.base) : undefined;
  const changed = toss ? hexagramFor(toss.changed) : undefined;
  if(order&&access.edition) return <ReportResult sku="ASTRO_ICHING_BOOK" order={order} access={access}/>;
  return <>
    <section className="astroForm">
      <h2>Tirada de tres monedas</h2>
      <p>Seis líneas, de abajo hacia arriba. Los valores 6 y 9 cambian; 7 y 8 permanecen.</p>
      <button className="ctaButton" type="button" disabled={access.busy} onClick={() => present(tossSixLines())}>Lanzar las tres monedas</button>
      <details className="astroAspects"><summary>Introducir mis seis líneas</summary>
        <div className="astroFields">{manual.map((line, i) => <label key={i}>Línea {i + 1}<select value={line} onChange={event => {
          const value = Number(event.target.value) as Line;
          setManual(previous => previous.map((item, index) => index === i ? value : item));
        }}>{[6, 7, 8, 9].map(value => <option key={value}>{value}</option>)}</select></label>)}</div>
        <button type="button" className="ghostButton" disabled={access.busy} onClick={() => present(resolveLines(manual))}>Interpretar mis líneas</button>
      </details>
      {toss && initial && changed && <div className="astroReadingCard" aria-live="polite">
        <strong>{toss.lines.join(' · ')} (de abajo a arriba)</strong>
        <p>Principal: {initial.symbol} {initial.number}. {initial.name}</p>
        <p>Resultante: {changed.symbol} {changed.number}. {changed.name} · {toss.moving} líneas móviles</p>
      </div>}
    </section>
    <section className="astroResult">
      <h2>{freeAccess ? 'Índice de los 64 hexagramas' : 'Muestra del índice de los 64 hexagramas'}</h2>
      <div className="astroForm"><label className="astroField">Elegir hexagrama<select value={selected} onChange={event => setSelected(Number(event.target.value))}>
        {(freeAccess ? hexagrams : hexagrams.slice(0,8)).map(item => <option value={item.number} key={item.number}>{item.number}. {item.name} {item.chinese}</option>)}
      </select></label></div>
      <article className="astroReadingCard"><h3>{entry.symbol} {entry.number}. {entry.name} <span lang="zh-Hant">{entry.chinese}</span></h3>
        <p>{entry.upper.name} / {entry.lower.name}</p>
      </article>
    </section>
    <ReportResult sku="ASTRO_ICHING_BOOK" order={order} access={access}/>
  </>;
}
