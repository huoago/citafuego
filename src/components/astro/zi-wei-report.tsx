'use client';

import { useRef, useState, type FormEvent } from 'react';
import { calculateZiWei } from '@/lib/astro/zi-wei';
import { birthDateMax, birthDateMin } from '@/lib/astro/birth-input';
import { useAstroBrowserReady } from './birth-fields';
import { downloadAstroReport } from './report-pdf';

type Chart = ReturnType<typeof calculateZiWei>;
const prompts = [
  'Identidad: ¿Qué rasgo tuyo aparece en contextos distintos?',
  'Vínculos: ¿Qué hábito te gustaría cultivar con tus personas cercanas?',
  'Vocación: ¿Qué tipo de tarea te deja con más energía al terminar?',
];

export function ZiWeiReport() {
  const browserReady = useAstroBrowserReady();
  const [chart, setChart] = useState<Chart>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const result = useRef<HTMLElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChart(undefined);
    setError('');
    const fields = new FormData(event.currentTarget);
    try {
      setChart(calculateZiWei(String(fields.get('date')), String(fields.get('time')), fields.get('convention') === 'female' ? 'female' : 'male'));
      requestAnimationFrame(() => result.current?.focus());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo calcular la carta Zi Wei.'); }
  }

  async function save() {
    if (!chart) return;
    setSaving(true);
    setError('');
    try {
      await downloadAstroReport('Carta Zi Wei Dou Shu', `${chart.date} · Fecha lunar ${chart.lunarDate}`, [
        { title: 'Indicadores tradicionales', lines: [`Estrella rectora natal: ${chart.soul}`, `Estrella rectora corporal: ${chart.body}`] },
        { title: 'Doce palacios y estrellas mayores', lines: chart.palaces.map(palace => `${palace.name} (${palace.stem} ${palace.branch}): ${palace.stars.join(', ') || 'sin estrella mayor en este palacio'}`) },
        { title: 'Ciclos tradicionales de diez años', lines: [...chart.palaces].sort((a,b)=>a.ageRange[0]-b.ageRange[0]).map(palace =>
          `${palace.ageRange.join('–')} · ${palace.name}${palace.transformations.length ? ` · ${palace.transformations.join(', ')}` : ''}`) },
        { title: 'Preguntas para reflexionar', lines: prompts },
      ], 'zi-wei');
    } catch { setError('La descarga falló. Vuelve a intentarlo.'); }
    finally { setSaving(false); }
  }

  return <>
    <noscript><p>Activa JavaScript para calcular la carta en tu navegador.</p></noscript>
    <form className="astroForm" inert={!browserReady} onSubmit={submit}>
      <div className="astroFields">
        <label>Fecha de nacimiento <input name="date" type="date" min={birthDateMin} max={birthDateMax} required /></label>
        <label>Hora de nacimiento <input name="time" type="time" required /></label>
        <label>Parámetro tradicional <select name="convention" required defaultValue="">
          <option value="" disabled>Seleccionar</option><option value="female">Femenino</option><option value="male">Masculino</option>
        </select></label>
      </div>
      <p className="astroNote">El cálculo usa la hora civil de nacimiento. El parámetro tradicional forma parte de la configuración del método Zi Wei.</p>
      <button className="ctaButton" type="submit">Calcular carta Zi Wei</button>
    </form>
    {error && <p className="astroError" role="alert">{error}</p>}
    {chart && <section className="astroResult" ref={result} tabIndex={-1} aria-labelledby="ziwei-result-heading">
      <h2 id="ziwei-result-heading">Tus doce palacios</h2>
      <p>Fecha lunar {chart.lunarDate} · Rectores {chart.soul} y {chart.body}</p>
      <div className="astroPillars astroPalaces">{chart.palaces.map(palace => <article key={palace.name}>
        <h3>{palace.name} <span lang="zh-Hans">{palace.symbol}</span></h3>
        <p>{palace.stem} {palace.branch}{palace.body ? ' · Palacio corporal' : ''}</p>
        <p>{palace.stars.join(', ') || 'Sin estrella mayor en este palacio'}</p>
        <p>Ciclo de edad tradicional: {palace.ageRange.join('–')}</p>
        {palace.transformations.length > 0 && <small>Transformaciones: {palace.transformations.join(', ')}</small>}
      </article>)}</div>
      <h3>Preguntas para reflexionar</h3><ul>{prompts.map(prompt => <li key={prompt}>{prompt}</li>)}</ul>
      <button className="ctaButton" type="button" disabled={saving} onClick={save}>{saving ? 'Preparando PDF…' : 'Descargar informe PDF'}</button>
    </section>}
  </>;
}
