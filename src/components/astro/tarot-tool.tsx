'use client';

import { ReportResult,usePaidReport } from './report-access';

const sku='ASTRO_TAROT_REPORT';

export function LoveTarot({order,embedded}: {order?:string;embedded?:boolean} = {}) {
  const access=usePaidReport(sku,order);
  if(order&&access.edition) return <ReportResult sku={sku} order={order} access={access}/>;
  return <section className="astroForm">
    <p className="astroNote">Tirada de contexto, presente y próximo paso. Se usan las 78 cartas sin repetir ninguna.</p>
    <button className="ctaButton" type="button" disabled={access.busy} onClick={()=>void access.generate({},true)}>
      {access.report ? 'Hacer otra tirada' : 'Sacar 3 cartas del amor'}
    </button>
    <ReportResult sku={sku} order={order} access={access} embedded={embedded}/>
  </section>;
}
