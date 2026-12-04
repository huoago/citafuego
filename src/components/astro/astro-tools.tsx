'use client';

import { useState, type FormEvent } from 'react';
import { MoonPhase } from 'astronomy-engine';
import { planetPositions, zodiacTheme } from '@/lib/astro/natal-chart';
import { birthTimes } from '@/lib/astro/birth-input';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';

const prompts = [
  'Anota una decisión pequeña que puedas tomar hoy.', 'Pregunta antes de asumir qué necesita otra persona.',
  'Haz espacio para una tarea que has postergado.', 'Observa qué parte de tu plan necesita revisarse.',
  'Elige un compromiso realista para el resto de la semana.', 'Identifica una conversación que quieras retomar.',
  'Haz un balance de qué te resultó fácil y qué te costó.',
];

export function HoroscopeToday() {
  const [result, setResult] = useState<{ sign: string; theme: string; date: string; moon: number; prompt: string }>();
  const [error, setError] = useState('');
  const ready = useAstroBrowserReady();

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const birth = birthTimes(readBirthFields(new FormData(event.currentTarget), 'solar'));
      const solar = planetPositions(birth.instant)[0];
      const date = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);
      const noonLima = new Date(`${date}T17:00:00Z`);
      const day = Math.floor(noonLima.getTime() / 86_400_000);
      setResult({ sign: solar.sign, theme: zodiacTheme(solar.signIndex), date, moon: MoonPhase(noonLima), prompt: prompts[(day + solar.signIndex) % prompts.length] });
    } catch (cause) { setResult(undefined); setError(cause instanceof Error ? cause.message : 'No se pudo calcular el signo.'); }
  }

  return <>
    <form className="astroForm" inert={!ready} onSubmit={calculate}>
      <BirthFields prefix="solar"/>
      <p className="astroNote">Sin hora, se usa el mediodía de nacimiento como aproximación. Cerca de un cambio de signo, ingresa la hora exacta.</p>
      <button className="ctaButton" type="submit">Ver mi signo y lectura de hoy</button>
    </form>
    {error && <p role="alert" className="astroError">{error}</p>}
    {result && <section className="astroResult" aria-live="polite">
      <h2>{result.sign} · {result.date} (Lima)</h2>
      <p>Contexto astronómico: separación eclíptica Luna–Sol {result.moon.toFixed(1)}° al mediodía de Lima.</p>
      <p>Lectura simbólica sobre {result.theme}. {result.prompt}</p>
    </section>}
  </>;
}
