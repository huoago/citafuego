'use client';

import { useRef, useState, type FormEvent } from 'react';
import { chartZodiac, calculateNatalChart } from '@/lib/astro/natal-chart';
import { offsetLabel } from '@/lib/astro/birth-input';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';
import { downloadAstroReport } from './report-pdf';

const locations = [
  { name: 'Lima', latitude: -12.0464, longitude: -77.0428, offset: -300, zone: 'America/Lima' },
  { name: 'Bogotá', latitude: 4.711, longitude: -74.0721, offset: -300, zone: 'America/Bogota' },
  { name: 'Ciudad de México', latitude: 19.4326, longitude: -99.1332, offset: -360, zone: 'America/Mexico_City' },
  { name: 'São Paulo', latitude: -23.5505, longitude: -46.6333, offset: -180, zone: 'America/Sao_Paulo' },
  { name: 'Madrid', latitude: 40.4168, longitude: -3.7038, offset: 60, zone: 'Europe/Madrid' },
  { name: 'Pekín', latitude: 39.9042, longitude: 116.4074, offset: 480, zone: 'Asia/Shanghai' },
];
const markerColors = ['#a34513', '#394278', '#3c7746', '#992d68', '#bc3835', '#895f16', '#485f82', '#2a7877', '#4a51a8', '#37404d'];
type Chart = ReturnType<typeof calculateNatalChart>;

function Wheel({ chart }: { chart: Chart }) {
  function point(longitude: number, radius: number) {
    const angle = Math.PI * (180 + chart.ascendant.longitude - longitude) / 180;
    return [160 + radius * Math.cos(angle), 160 + radius * Math.sin(angle)] as const;
  }
  return <svg className="astroWheel" role="img" aria-label="Rueda zodiacal con las posiciones de los planetas y el ascendente" viewBox="0 0 320 320">
    <circle cx="160" cy="160" r="150" fill="none" stroke="currentColor" />
    <circle cx="160" cy="160" r="118" fill="none" stroke="currentColor" />
    {chartZodiac.map(({ name, glyph }, index) => {
      const [x1, y1] = point(index * 30, 118);
      const [x2, y2] = point(index * 30, 150);
      const [x, y] = point(index * 30 + 15, 134);
      return <g key={name}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor"/>
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor">{glyph}</text></g>;
    })}
    <path d="M15 160h27" stroke="currentColor" strokeWidth="3"/><text x="47" y="164" fill="currentColor" fontSize="10">ASC</text>
    {chart.positions.map((position, index) => {
      const [x, y] = point(position.longitude, 102 - 6 * index);
      const [edgeX, edgeY] = point(position.longitude, 118);
      return <g key={position.name}>
        <title>{position.name} · {position.sign} {position.degrees}</title>
        <line x1={x} x2={edgeX} y1={y} y2={edgeY} stroke={markerColors[index]} strokeOpacity="0.55"/>
        <circle cx={x} cy={y} r="8" fill={markerColors[index]}/>
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="9">{index + 1}</text>
      </g>;
    })}
  </svg>;
}

export function NatalReport({ edition }: { edition?: string } = {}) {
  const browserReady = useAstroBrowserReady();
  const [location, setLocation] = useState('0');
  const chosen = locations[Number(location)];
  const [report, setReport] = useState<{ chart: Chart; label: string }>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const result = useRef<HTMLElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setReport(undefined);
    const data = new FormData(event.currentTarget);
    const latitude = chosen?.latitude ?? Number(data.get('latitude'));
    const longitude = chosen?.longitude ?? Number(data.get('longitude'));
    try {
      const input = readBirthFields(data, 'natal');
      const chart = calculateNatalChart({ ...input, latitude, longitude });
      const place = chosen?.name ?? `${latitude}°, ${longitude}°`;
      setReport({ chart, label: `${input.date} · ${input.time} · ${offsetLabel(input.offset)} · ${place}` });
      requestAnimationFrame(() => result.current?.focus());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo calcular la carta.'); }
  }

  async function save() {
    if (!report) return;
    setSaving(true);
    setError('');
    const { chart, label } = report;
    try {
      await downloadAstroReport('Carta natal occidental', label, [
        { title: 'Posiciones en el zodíaco tropical', lines: [
          `Ascendente: ${chart.ascendant.sign} ${chart.ascendant.degrees.replace('′', "'")}`,
          ...chart.positions.map(item => `${item.name}: ${item.sign} ${item.degrees.replace('′', "'")} · Casa ${item.house}`),
        ] },
        ...chart.themes.map(({ title, description }) => ({ title, lines: [description] })),
        { title: 'Aspectos principales', lines: chart.aspects.length ? chart.aspects.map(item => `${item.first} / ${item.second}: ${item.name} (orbe ${item.orb.toFixed(1)}°)`) : ['Sin aspectos principales dentro de los orbes seleccionados.'] },
        { title: 'Método', lines: ['Posiciones geocéntricas con Astronomy Engine. Las casas usan el sistema de signos enteros.'] },
      ], 'carta-natal', { edition, wheel: chart });
    } catch { setError('La descarga falló. Vuelve a intentarlo.'); }
    finally { setSaving(false); }
  }

  return <>
    <noscript><p>Activa JavaScript para calcular la carta en tu navegador.</p></noscript>
    <form className="astroForm" inert={!browserReady} onSubmit={submit}>
      <label className="astroField">Lugar de nacimiento <select name="location" value={location} onChange={event => setLocation(event.target.value)}>
        {locations.map((city, index) => <option key={city.name} value={index}>{city.name}</option>)}<option value="custom">Introducir coordenadas</option>
      </select></label>
      {!chosen && <div className="astroFields">
        <label>Latitud (sur negativo) <input name="latitude" type="number" required step="any" min="-89.9" max="89.9" /></label>
        <label>Longitud (oeste negativo) <input name="longitude" type="number" required step="any" min="-180" max="180" /></label>
      </div>}
      <BirthFields prefix="natal" timeRequired offset={chosen?.offset ?? 0} defaultZone={chosen?.zone ?? 'manual'} />
      <p className="astroNote">La zona horaria usa el desfase histórico. Si la hora civil se repitió, usa el desfase UTC documentado.</p>
      <button className="ctaButton" type="submit">Calcular carta natal</button>
    </form>
    {error && <p className="astroError" role="alert">{error}</p>}
    {report && <section className="astroResult" tabIndex={-1} ref={result} aria-labelledby="natal-result-heading">
      <h2 id="natal-result-heading">Tu carta natal</h2><p>{report.label}</p>
      <p><strong>Ascendente {report.chart.ascendant.sign}</strong> · {report.chart.ascendant.degrees}</p>
      <div className="astroChartLayout">
        <Wheel chart={report.chart} />
        <table className="astroTable"><caption>Posiciones geocéntricas · zodíaco tropical</caption>
          <thead><tr><th scope="col">Cuerpo</th><th scope="col">Signo y grado</th><th scope="col">Casa</th></tr></thead>
          <tbody>{report.chart.positions.map((item, index) => <tr key={item.name}>
            <th scope="row">{index + 1}. {item.name}</th><td>{item.sign} {item.degrees}</td><td>{item.house}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="astroThemes">{report.chart.themes.map(theme => <article key={theme.title}><h3>{theme.title}</h3><p>{theme.description}</p></article>)}</div>
      <details className="astroAspects"><summary>Aspectos principales ({report.chart.aspects.length})</summary>
        {report.chart.aspects.length > 0 ? <ul>{report.chart.aspects.map(item => <li key={`${item.first}-${item.second}`}>{item.first} y {item.second} · {item.name} · orbe {item.orb.toFixed(1)}°</li>)}</ul> : <p>Sin aspectos dentro de los orbes seleccionados.</p>}
      </details>
      <p className="astroNote">Las casas se calculan por signos enteros a partir del ascendente.</p>
      <button className="ctaButton" type="button" disabled={saving} onClick={save}>{saving ? 'Preparando PDF…' : 'Descargar informe PDF'}</button>
    </section>}
  </>;
}
