'use client';

import { useRef, useState, type FormEvent } from 'react';
import { SiteText } from '@/components/site-language';
import { birthDateMax, birthDateMin } from '@/lib/astro/birth-input';
import { annualBirthReport, coupleReport, fengShuiReport, numerologyReport, workbookGoals, workbookReport,
  zodiacReport, type CulturalReport } from '@/lib/astro/cultural-reports';
import type { AstroProduct } from '@/lib/astro/report-catalog';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';
import { downloadAstroReport } from './report-pdf';

type FormProduct = Exclude<AstroProduct, 'ASTRO_BAZI_REPORT' | 'ASTRO_BIRTH_CHART' | 'ASTRO_TAROT_REPORT' | 'ASTRO_ICHING_BOOK'>;
const labels = {
  date: { es: 'Fecha de nacimiento', en: 'Birth date', pt: 'Data de nascimento', zh: '出生日期' },
  submit: { es: 'Generar informe', en: 'Generate report', pt: 'Gerar relatório', zh: '生成报告' },
  name: { es: 'Nombre en alfabeto latino (opcional)', en: 'Name in Latin script (optional)', pt: 'Nome em alfabeto latino (opcional)', zh: '姓名拼音或拉丁字母（选填）' },
};

export function ReportContent({ report, edition }: { report: CulturalReport; edition?: string }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function save() {
    setSaving(true);
    setError(false);
    try { await downloadAstroReport(report.title, report.subtitle, report.sections, report.slug, { edition }); }
    catch { setError(true); }
    finally { setSaving(false); }
  }
  return <>
    <p className="astroNote">{report.subtitle}</p>
    {edition && <button className="ctaButton" type="button" disabled={saving} onClick={save}>{saving ? 'Preparando PDF…' : 'Descargar informe PDF'}</button>}
    {error && <p className="astroError" role="alert">No se pudo guardar el PDF. Vuelve a intentarlo.</p>}
    <div className="astroReportSections">{report.sections.map((item, index) => <article className="astroReadingCard" key={`${item.title}-${index}`}>
      <h3>{item.title}</h3>{item.lines.map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}
    </article>)}</div>
  </>;
}

function build(product: FormProduct, data: FormData) {
  const value = (key: string) => String(data.get(key) ?? '');
  switch (product) {
    case 'ASTRO_YEAR_REPORT': return annualBirthReport(readBirthFields(data, 'first'));
    case 'ASTRO_COUPLE_REPORT': return coupleReport(readBirthFields(data, 'first'), readBirthFields(data, 'second'));
    case 'ASTRO_NUMEROLOGY_REPORT': return numerologyReport(value('date'), value('name'));
    case 'ASTRO_CHINESE_ZODIAC': return zodiacReport(value('date'));
    case 'ASTRO_FENG_SHUI_REPORT': return fengShuiReport(Number(value('bearing') || Number.NaN), value('room'));
    case 'ASTRO_SELF_DISCOVERY': return workbookReport(Number(value('goal') || Number.NaN), value('date'));
  }
}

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

export function CulturalReportTool({ product, edition }: { product: FormProduct; edition?: string }) {
  const [report, setReport] = useState<CulturalReport>();
  const [error, setError] = useState('');
  const ready = useAstroBrowserReady();
  const target = useRef<HTMLElement>(null);

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      setReport(build(product, new FormData(event.currentTarget)));
      requestAnimationFrame(() => target.current?.focus());
    } catch (cause) {
      setReport(undefined);
      setError(cause instanceof Error ? cause.message : 'No se pudo generar el informe.');
    }
  }

  return <>
    <form className="astroForm" inert={!ready} onSubmit={generate}>
      <Fields product={product}/>
      <button type="submit" className="ctaButton"><SiteText copy={labels.submit}/></button>
    </form>
    {error && <p className="astroError" role="alert">{error}</p>}
    {report && <section ref={target} tabIndex={-1} className="astroResult" aria-label={report.title}>
      <h2>{report.title}</h2><ReportContent report={report} edition={edition}/>
    </section>}
  </>;
}
