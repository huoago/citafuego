'use client';

import { useMemo, useState } from 'react';
import { skyCalendar } from '@/lib/astro/sky-calendar';

const zones = ['America/Lima','UTC','Asia/Shanghai','Europe/Madrid','America/New_York','America/Sao_Paulo'];
const filters = { all:'Todos los eventos', moon:'Fases lunares', seasons:'Equinoccios y solsticios', eclipses:'Eclipses' };

export function SkyView() {
  const [year, setYear] = useState(2027);
  const [zone, setZone] = useState(zones[0]);
  const [filter, setFilter] = useState<keyof typeof filters>('all');
  const [error, setError] = useState('');
  const events = useMemo(() => skyCalendar(year), [year]);
  const clock = new Intl.DateTimeFormat('es-PE', {timeZone:zone, dateStyle:'medium', timeStyle:'short'});
  return <>
    <form className="astroForm" onSubmit={event => {
      event.preventDefault();
      const next = Number(new FormData(event.currentTarget).get('year'));
      if (!Number.isInteger(next) || next < 1901 || next > 2099) { setError('Elige un año de 1901 a 2099.'); return; }
      setError(''); setYear(next);
    }}>
      <div className="astroFields">
        <label>Año UTC<input name="year" type="number" min="1901" max="2099" defaultValue={year} required/></label>
        <label>Zona horaria<select value={zone} onChange={event => setZone(event.target.value)}>{zones.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Tipo de evento<select value={filter} onChange={event => setFilter(event.target.value as keyof typeof filters)}>{Object.entries(filters).map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label>
      </div>
      <button className="ctaButton" type="submit">Consultar año</button>
    </form>
    {error && <p className="astroError" role="alert">{error}</p>}
    <section className="astroResult">
      <h2>Eventos astronómicos de {year}</h2>
      <p className="astroNote">Las fechas de eclipses corresponden al máximo global. La visibilidad depende de la ubicación; consulta los mapas oficiales para planificar una observación.</p>
      <table className="astroTable"><caption>{filters[filter]} · {zone}</caption><thead><tr><th scope="col">Evento</th><th scope="col">Hora local</th></tr></thead>
        <tbody>{events.filter(event => filter === 'all' || event.group === filter).map(({title, date}) => <tr key={title + date.toISOString()}>
          <th scope="row">{title}</th><td><time dateTime={date.toISOString()}>{clock.format(date)}</time></td>
        </tr>)}</tbody>
      </table>
    </section>
  </>;
}
