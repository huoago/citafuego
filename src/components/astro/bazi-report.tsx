'use client';

import { useRef, useState, type FormEvent } from 'react';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';
import { downloadAstroReport } from './report-pdf';
import { calculateBazi, compareBazi } from '@/lib/astro/bazi';
import { offsetLabel, type BirthInput } from '@/lib/astro/birth-input';

type Chart = ReturnType<typeof calculateBazi>;
const pillarNotes = 'El año y mes siguen los términos solares. El día cambia a medianoche y la hora usa el reloj civil de nacimiento.';

function Pillars({ chart }: { chart: Chart }) {
  return <>
    <p>Maestro del día <strong>{chart.dayMaster} {chart.dayPolarity}</strong></p>
    <div className="astroPillars">
      {chart.pillars.map(pillar => <article key={pillar.label}>
        <strong>{pillar.label}</strong><b lang="zh-Hans">{pillar.symbols}</b>
        <p>{pillar.spelling} · {pillar.animal}</p><p>{pillar.elements.join(' / ')} · {pillar.polarity}</p>
        <small>Tallos ocultos <span lang="zh-Hans">{pillar.hidden.join(' ')}</span></small>
      </article>)}
    </div>
    <h3>Cinco elementos visibles</h3>
    <div className="astroElements">
      {chart.distribution.map(({ name, count }) => <label key={name}>{name} <meter min={0} max={chart.pillars.length * 2} value={count}>{count}</meter> <b>{count}</b></label>)}
    </div>
  </>;
}

function pdfPillars(chart: Chart) {
  return chart.pillars.map(pillar => `${pillar.label}: ${pillar.spelling} (${pillar.animal}), ${pillar.elements.join(' / ')}, ${pillar.polarity}`);
}

export function BaziReport({ edition }: { edition?: string } = {}) {
  const browserReady = useAstroBrowserReady();
  const [compare, setCompare] = useState(false);
  const [report, setReport] = useState<{ chart: Chart; input: BirthInput; second?: Chart }>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const result = useRef<HTMLElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setReport(undefined);
    const data = new FormData(event.currentTarget);
    try {
      const input = readBirthFields(data, 'first');
      const chart = calculateBazi(input);
      const second = compare ? calculateBazi(readBirthFields(data, 'second')) : undefined;
      setReport({ chart, input, second });
      requestAnimationFrame(() => result.current?.focus());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo calcular la carta.'); }
  }

  async function save() {
    if (!report) return;
    setSaving(true);
    setError('');
    const { chart, input, second } = report;
    try {
      const sections = [
        { title: 'Pilares de nacimiento', lines: pdfPillars(chart) },
        { title: 'Cinco elementos visibles', lines: chart.distribution.map(({ name, count }) => `${name}: ${count}`) },
        ...chart.themes.map(({ title, description }) => ({ title, lines: [description] })),
        { title: 'Método', lines: [pillarNotes, ...(input.time ? [] : ['Sin hora de nacimiento. Se muestran tres pilares y se usa el mediodía local para los términos solares.'])] },
      ];
      if (second) sections.splice(2, 0, { title: 'Segunda carta y afinidad', lines: [...pdfPillars(second), compareBazi(chart, second)] });
      await downloadAstroReport('Carta BaZi', `${input.date} · ${input.time || 'Hora desconocida'} · ${offsetLabel(input.offset)}`, sections, 'bazi', { edition });
    } catch { setError('La descarga falló. Vuelve a intentarlo.'); }
    finally { setSaving(false); }
  }

  return <>
    <noscript><p>Activa JavaScript para calcular la carta en tu navegador.</p></noscript>
    <form className="astroForm" inert={!browserReady} onSubmit={submit}>
      <fieldset><legend>{compare ? 'Primera persona' : 'Datos de nacimiento'}</legend><BirthFields prefix="first" /></fieldset>
      <label className="astroCheckbox"><input type="checkbox" checked={compare} onChange={event => { setCompare(event.target.checked); setReport(undefined); setError(''); }} /> Comparar con otra persona</label>
      {compare && <fieldset><legend>Segunda persona</legend><BirthFields prefix="second" /></fieldset>}
      <p className="astroNote">Selecciona la zona del lugar de nacimiento o el desfase UTC documentado.</p>
      <button className="ctaButton" type="submit">{compare ? 'Comparar cartas BaZi' : 'Calcular mi carta BaZi'}</button>
    </form>
    {error && <p className="astroError" role="alert">{error}</p>}
    {report && <section className="astroResult" ref={result} tabIndex={-1} aria-labelledby="bazi-result-heading">
      <h2 id="bazi-result-heading">{report.second ? 'Primera carta BaZi' : 'Tu carta BaZi'}</h2>
      <p>{report.input.date} · {report.input.time || 'Hora desconocida'} · {offsetLabel(report.input.offset)}</p>
      {!report.input.time && <p className="astroNote">Se muestran tres pilares. Para el año y mes solar se usa el mediodía local; si naciste el día de un cambio de término solar, verifica la hora para confirmarlos.</p>}
      <Pillars chart={report.chart} />
      {report.second && <><h2>Segunda carta BaZi</h2><Pillars chart={report.second} />
        <h3>Afinidad simbólica</h3><p>{compareBazi(report.chart, report.second)}</p></>}
      <div className="astroThemes">{report.chart.themes.map(theme => <article key={theme.title}><h3>{theme.title}</h3><p>{theme.description}</p></article>)}</div>
      <p className="astroNote">{pillarNotes} El recuento suma tallos y ramas visibles. Los tallos ocultos se muestran como referencia.</p>
      <button className="ctaButton" type="button" disabled={saving} onClick={save}>{saving ? 'Preparando PDF…' : 'Descargar informe PDF'}</button>
    </section>}
  </>;
}
