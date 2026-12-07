'use client';

import { useState, type FormEvent } from 'react';
import { SiteText } from '@/components/site-language';
import { birthDateMax,birthDateMin } from '@/lib/astro/birth-input';
import { birthReportFields,workbookGoals } from '@/lib/astro/report-input';
import type { AstroProduct } from '@/lib/astro/report-catalog';
import { BirthFields,readBirthFields,useAstroBrowserReady } from './birth-fields';
import { ReportResult,usePaidReport } from './report-access';

type FormProduct = Extract<AstroProduct, 'ASTRO_YEAR_REPORT' | 'ASTRO_COUPLE_REPORT' | 'ASTRO_NUMEROLOGY_REPORT' | 'ASTRO_CHINESE_ZODIAC' | 'ASTRO_FENG_SHUI_REPORT' | 'ASTRO_SELF_DISCOVERY'>;
const labels = {
  date: { es: 'Fecha de nacimiento', en: 'Birth date', pt: 'Data de nascimento', zh: '出生日期' },
  submit: { es: 'Generar informe', en: 'Generate report', pt: 'Gerar relatório', zh: '生成报告' },
  name: { es: 'Nombre en alfabeto latino (opcional)', en: 'Name in Latin script (optional)', pt: 'Nome em alfabeto latino (opcional)', zh: '姓名拼音或拉丁字母（选填）' },
};

function Fields({ product }: { product: FormProduct }) {
  switch (product) {
    case 'ASTRO_YEAR_REPORT': return <BirthFields prefix="first"/>;
    case 'ASTRO_COUPLE_REPORT': return <>
      <fieldset><legend>Persona A</legend><BirthFields prefix="first" timeRequired/></fieldset>
      <fieldset><legend>Persona B</legend><BirthFields prefix="second" timeRequired/></fieldset>
      <p className="astroNote">Elige el desfase UTC vigente en cada lugar cuando nació cada persona.</p>
    </>;
    case 'ASTRO_NUMEROLOGY_REPORT': case 'ASTRO_CHINESE_ZODIAC': return <div className="astroFields">
      <label><SiteText copy={labels.date}/><input type="date" name="date" min={birthDateMin} max={birthDateMax} required/></label>
      {product === 'ASTRO_NUMEROLOGY_REPORT' && <label><SiteText copy={labels.name}/><input name="name" autoComplete="off" maxLength={120}/></label>}
    </div>;
    case 'ASTRO_FENG_SHUI_REPORT': return <div className="astroFields">
      <label>Rumbo de la brújula en grados<input type="number" name="bearing" min={0} max={360} step="any" required/></label>
      <label>Espacio que observas<input name="room" placeholder="Sala, estudio…" maxLength={80} required/></label>
    </div>;
    case 'ASTRO_SELF_DISCOVERY': return <div className="astroFields">
      <label>Enfoque<select name="goal" defaultValue="" required><option value="">Selecciona un enfoque</option>{workbookGoals.map((goal, i) => <option key={goal} value={i}>{goal}</option>)}</select></label>
      <label>Fecha de inicio<input type="date" name="date" min={birthDateMin} max={birthDateMax} required/></label>
    </div>;
  }
}

export function CulturalReportTool({product,order}: {product:FormProduct;order?:string}) {
  const ready=useAstroBrowserReady();
  const access=usePaidReport(product,order);
  const [inputError,setInputError]=useState('');
  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInputError('');
    const data = new FormData(event.currentTarget);
    try {
      const fields = product==='ASTRO_YEAR_REPORT' || product==='ASTRO_COUPLE_REPORT'
        ? {...birthReportFields('first',readBirthFields(data,'first')),
          ...(product==='ASTRO_COUPLE_REPORT' ? birthReportFields('second',readBirthFields(data,'second')) : {})}
        : Object.fromEntries(Array.from(data,([key,value])=>[key,String(value)]));
      void access.generate(fields);
    } catch (error) { setInputError(error instanceof Error ? error.message : 'Revisa los datos.'); }
  }
  if(order&&access.edition) return <ReportResult sku={product} order={order} access={access}/>;
  return <>
    <form className="astroForm" inert={!ready} onSubmit={generate}>
      <Fields product={product}/>
      <button type="submit" className="ctaButton" disabled={access.busy}><SiteText copy={labels.submit}/></button>
    </form>
    {inputError && <p role="alert">{inputError}</p>}
    <ReportResult sku={product} order={order} access={access}/>
  </>;
}
