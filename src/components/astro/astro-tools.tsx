'use client';

import { useState, type FormEvent } from 'react';
import { Body, Illumination, MoonPhase } from 'astronomy-engine';
import { planetPositions, zodiacTheme } from '@/lib/astro/natal-chart';
import { birthTimes } from '@/lib/astro/birth-input';
import { BirthFields, readBirthFields, useAstroBrowserReady } from './birth-fields';

const phases = ['Luna nueva','Luna creciente','Cuarto creciente','Gibosa creciente',
  'Luna llena','Gibosa menguante','Cuarto menguante','Luna menguante'];

const prompts = [
  'Anota una decisión pequeña que puedas tomar hoy.', 'Pregunta antes de asumir qué necesita otra persona.',
  'Haz espacio para una tarea que has postergado.', 'Observa qué parte de tu plan necesita revisarse.',
  'Elige un compromiso realista para el resto de la semana.', 'Identifica una conversación que quieras retomar.',
  'Haz un balance de qué te resultó fácil y qué te costó.',
  'Elige qué puedes terminar en lugar de abrir otra tarea.',
  'Recuerda un momento reciente en el que cambiaste de opinión.',
  'Dedica un rato sin distracciones a algo que has elegido tú.',
  'Escribe una pregunta que te gustaría hacer antes de tomar una decisión.',
  'Decide qué puedes pedir a otra persona con claridad.',
  'Recuerda un logro pequeño y qué te ayudó a conseguirlo.',
  'Reserva un momento para una actividad que te devuelve energía.',
  'Observa algo de tu rutina que podrías hacer más sencillo.',
  'Distingue entre lo que sabes y lo que estás suponiendo.',
  'Piensa qué conversación merece un espacio tranquilo.',
  'Escoge un límite que puedas expresar con claridad.',
];

export function HoroscopeToday() {
  const [result, setResult] = useState<{ sign: string; theme: string; date: string; moon: number; illumination: number; phase: string; prompt: string }>();
  const [error, setError] = useState('');
  const ready = useAstroBrowserReady();

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const birth = birthTimes(readBirthFields(new FormData(event.currentTarget), 'solar'));
      if (birth.instant.getTime() > Date.now() + 86_400_000) throw new Error('La fecha de nacimiento no puede estar en el futuro.');
      const solar = planetPositions(birth.instant)[0];
      const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima', dateStyle: 'short' }).format(new Date());
      const noonLima = new Date(`${date}T17:00:00Z`);
      const day = Math.floor(noonLima.getTime() / 86_400_000);
      const moon = MoonPhase(noonLima);
      const illumination = Math.round(Illumination(Body.Moon, noonLima).phase_fraction * 100);
      const phase = phases[Math.floor((moon + 22.5) / 45) % phases.length];
      setResult({ sign: solar.sign, theme: zodiacTheme(solar.signIndex), date, moon, illumination, phase,
        prompt: prompts[(day + solar.signIndex * 5) % prompts.length] });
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
      <p><strong>{result.phase}</strong> · {result.illumination} % de iluminación al mediodía de Lima.</p>
      <p className="astroNote">Fase aproximada a partir del ángulo eclíptico Luna–Sol de {result.moon.toFixed(1)}°.</p>
      <p>Lectura simbólica sobre {result.theme}. {result.prompt}</p>
    </section>}
  </>;
}
