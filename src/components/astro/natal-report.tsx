'use client';

import { SiteText } from '@/components/site-language';
import { wholeSignExplanation, wholeSignLabel } from '@/lib/astro/disclosures';

import { useState, type FormEvent } from 'react';
import { birthReportFields, reportCities } from '@/lib/astro/report-input';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';
import { ReportResult, usePaidReport } from './report-access';

const sku='ASTRO_BIRTH_CHART';

export function NatalReport({order}: {order?:string} = {}) {
  const access=usePaidReport(sku,order);
  const ready=useAstroBrowserReady();
  const [location,setLocation]=useState('0');
  const [error,setError]=useState('');
  const chosen=reportCities[Number(location)];
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError('');
    const data=new FormData(event.currentTarget);
    try {
      void access.generate({...birthReportFields('natal',readBirthFields(data,'natal')),location,
        latitude:String(data.get('latitude')??''),longitude:String(data.get('longitude')??'')});
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Revisa los datos.'); }
  }
  return <>
    <aside className="astroNote" data-whole-sign>
      <strong><SiteText copy={wholeSignLabel}/></strong>
      <p><SiteText copy={wholeSignExplanation}/></p>
    </aside>
    {order && access.edition ? <ReportResult sku={sku} order={order} access={access}/> : <>
    <form className="astroForm" inert={!ready} onSubmit={submit}>
      <label className="astroField">Lugar de nacimiento <select name="location" value={location} onChange={event=>setLocation(event.target.value)}>
        {reportCities.map((city,index)=><option key={city.name} value={index}>{city.name}</option>)}<option value="custom">Introducir coordenadas</option>
      </select></label>
      {!chosen && <div className="astroFields">
        <label>Latitud (sur negativo)<input name="latitude" type="number" required step="any" min="-89.9" max="89.9"/></label>
        <label>Longitud (oeste negativo)<input name="longitude" type="number" required step="any" min="-180" max="180"/></label>
      </div>}
      <BirthFields prefix="natal" timeRequired offset={chosen?.offset ?? 0} defaultZone={chosen?.zone ?? 'manual'}/>
      <button className="ctaButton" type="submit" disabled={access.busy}>Calcular carta natal</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <ReportResult sku={sku} order={order} access={access}/>
    </>}
  </>;
}
