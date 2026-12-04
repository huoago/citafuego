'use client';

import { useState, type FormEvent } from 'react';
import { lunarCalendar, lunarToGregorian } from '@/lib/astro/bazi';
import { birthDateMax, birthDateMin } from '@/lib/astro/birth-input';
import { useAstroBrowserReady } from './birth-fields';

export function LunarCalendar() {
  const browserReady = useAstroBrowserReady();
  const [result, setResult] = useState<{ date: string; calendar: ReturnType<typeof lunarCalendar> }>();
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>, reverse = false) {
    event.preventDefault();
    setError('');
    setResult(undefined);
    const data = new FormData(event.currentTarget);
    try {
      const date = reverse ? lunarToGregorian(Number(data.get('year')), Number(data.get('month')), Number(data.get('day')), data.has('leap')) : String(data.get('date'));
      setResult({ date, calendar: lunarCalendar(date) });
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo consultar el calendario.'); }
  }

  return <>
    <noscript><p>Activa JavaScript para consultar el calendario.</p></noscript>
    <form className="astroForm" inert={!browserReady} onSubmit={submit}>
      <label className="astroField">Fecha gregoriana <input max={birthDateMax} min={birthDateMin} name="date" required type="date" /></label>
      <button className="ctaButton" type="submit">Consultar calendario lunar</button>
    </form>
    <details className="astroAspects">
      <summary>Convertir una fecha lunar a gregoriana</summary>
      <form className="astroForm" inert={!browserReady} onSubmit={event => submit(event, true)}>
        <div className="astroFields">
          <label>Año lunar<input type="number" name="year" min="1901" max="2099" required/></label>
          <label>Mes lunar<input type="number" name="month" min="1" max="12" required/></label>
          <label>Día lunar<input type="number" name="day" min="1" max="30" required/></label>
        </div>
        <label className="astroCheckbox"><input type="checkbox" name="leap"/> Mes intercalar</label>
        <button className="ctaButton" type="submit">Calcular fecha gregoriana</button>
      </form>
    </details>
    {error && <p className="astroError" role="alert">{error}</p>}
    {result && <section className="astroResult" aria-labelledby="lunar-date-heading">
      <h2 id="lunar-date-heading">Fecha lunar · {result.date}</h2>
      <p role="status">Año {result.calendar.year} · Mes {result.calendar.month}{result.calendar.leap ? ' intercalar' : ''} · Día {result.calendar.day} · {result.calendar.animal} · <span lang="zh-Hans">{result.calendar.symbols}</span></p>
      {result.calendar.festivals.length > 0 && <p>Festividades tradicionales · <span lang="zh-Hans">{result.calendar.festivals.join(' · ')}</span></p>}
      <table className="astroTable">
        <caption>24 términos solares de {result.date.slice(0, 4)} · horario de China (UTC+08:00)</caption>
        <thead><tr><th scope="col">Término</th><th scope="col">Fecha</th><th scope="col">Hora</th></tr></thead>
        <tbody>{result.calendar.solarTerms.map(term => <tr key={term.symbol} aria-current={term.date === result.date ? 'date' : undefined}>
          <th scope="row">{term.name} <span lang="zh-Hans">{term.symbol}</span></th><td>{term.date}</td><td>{term.time}</td>
        </tr>)}</tbody>
      </table>
    </section>}
  </>;
}
