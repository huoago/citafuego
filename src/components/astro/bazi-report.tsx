'use client';

import { useState, type FormEvent } from 'react';
import { birthReportFields } from '@/lib/astro/report-input';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';
import { ReportResult, usePaidReport } from './report-access';

const sku = 'ASTRO_BAZI_REPORT';

export function BaziReport({order}: {order?:string} = {}) {
  const access=usePaidReport(sku,order);
  const ready=useAstroBrowserReady();
  const [compare,setCompare]=useState(false);
  const [error,setError]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError('');
    const data=new FormData(event.currentTarget);
    try {
      void access.generate({...birthReportFields('first',readBirthFields(data,'first')),
        ...(compare ? birthReportFields('second',readBirthFields(data,'second')) : {})});
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Revisa los datos.'); }
  }
  if(order&&access.edition) return <ReportResult sku={sku} order={order} access={access}/>;
  return <>
    <form className="astroForm" inert={!ready} onSubmit={submit}>
      <fieldset><legend>{compare ? 'Primera persona' : 'Datos de nacimiento'}</legend><BirthFields prefix="first"/></fieldset>
      <label className="astroCheckbox"><input type="checkbox" checked={compare} onChange={event=>setCompare(event.target.checked)}/> Comparar con otra persona</label>
      {compare && <fieldset><legend>Segunda persona</legend><BirthFields prefix="second"/></fieldset>}
      <p className="astroNote">Selecciona la zona del lugar de nacimiento o el desfase UTC documentado.</p>
      <button className="ctaButton" type="submit" disabled={access.busy}>{compare ? 'Comparar cartas BaZi' : 'Calcular mi carta BaZi'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <ReportResult sku={sku} order={order} access={access}/>
  </>;
}
