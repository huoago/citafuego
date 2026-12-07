'use client';

import { birthDateMax,birthDateMin } from '@/lib/astro/birth-input';
import { useAstroBrowserReady } from './birth-fields';
import { ReportResult,usePaidReport } from './report-access';

const sku='ASTRO_ZI_WEI_REPORT';

export function ZiWeiReport({order}: {order?:string} = {}) {
  const access=usePaidReport(sku,order);
  const ready=useAstroBrowserReady();
  if(order&&access.edition) return <ReportResult sku={sku} order={order} access={access}/>;
  return <>
    <form className="astroForm" inert={!ready} onSubmit={event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      void access.generate(Object.fromEntries(Array.from(data,([key,value])=>[key,String(value)])));
    }}>
      <div className="astroFields">
        <label>Fecha de nacimiento <input name="date" type="date" min={birthDateMin} max={birthDateMax} required/></label>
        <label>Hora de nacimiento <input name="time" type="time" required/></label>
        <label>Parámetro tradicional <select name="convention" required defaultValue="">
          <option value="" disabled>Seleccionar</option><option value="female">Femenino</option><option value="male">Masculino</option>
        </select></label>
      </div>
      <p className="astroNote">El cálculo usa la hora civil de nacimiento.</p>
      <button className="ctaButton" type="submit" disabled={access.busy}>Calcular carta Zi Wei</button>
    </form>
    <ReportResult sku={sku} order={order} access={access}/>
  </>;
}
