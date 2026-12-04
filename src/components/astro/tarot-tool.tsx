'use client';

import { useState } from 'react';
import { drawLoveTarot, tarotReport } from '@/lib/astro/tarot-reading';
import { ReportContent } from './cultural-report-tool';

export function LoveTarot({ edition }: { edition?: string } = {}) {
  const [draw, setDraw] = useState<ReturnType<typeof drawLoveTarot>>();
  const [revealed, setRevealed] = useState<number[]>([]);
  return <section className="astroForm">
    <p className="astroNote">Tirada de contexto, presente y próximo paso. Se usan las 78 cartas sin repetir ninguna en la misma tirada.</p>
    <button className="ctaButton" type="button" onClick={() => { setDraw(drawLoveTarot()); setRevealed([]); }}>{draw ? 'Hacer otra tirada' : 'Sacar 3 cartas del amor'}</button>
    {draw && <div className="astroReportSections">
      {draw.map(({ card, position, reversed }, i) => <article className="astroReadingCard" key={card.id}>
        <h3>{position}</h3>
        {revealed.includes(i) ? <><strong>{card.name}</strong><p>{reversed ? 'Invertida' : 'Derecha'} · {reversed ? card.rev : card.up}</p></> :
          <button className="ghostButton" type="button" onClick={() => setRevealed(old => [...old, i])}>Revelar carta {i + 1}</button>}
      </article>)}
    </div>}
    {draw && revealed.length === 3 && <ReportContent report={tarotReport(draw)} edition={edition}/>}
  </section>;
}
