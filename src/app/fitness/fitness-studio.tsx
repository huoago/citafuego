'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import {
  CLOSURE_METRES, MIN_RUN_METRES, MAX_TRACK_POINTS, distanceBetween, inspectTrack, parseTrackFile, projectTrack, validPoint, type TrackPoint,
} from '@/lib/running-territory';
import styles from './fitness.module.css';

const example = [
  [40, 15], [150, 65], [265, 60], [360, 130], [345, 233],
  [256, 275], [143, 250], [101, 193], [33, 141], [29, 74], [40, 15],
].map(([x, y]) => ({lat: y / 111_195, lon: x / 111_195}));

const problems = {
  short: `Completa al menos ${MIN_RUN_METRES} m con cuatro o más puntos GPS.`,
  signal: 'La ruta tiene un salto de señal. Puedes guardar la distancia estimada sin reclamar territorio.',
  open: `Vuelve a menos de ${CLOSURE_METRES} m del inicio para cerrar el circuito.`,
  crossing: 'El recorrido se cruza o vuelve sobre sí mismo. Prueba un circuito con un solo contorno.',
  narrow: 'El circuito debe encerrar al menos 1 500 m².',
};

type Summary = { id: string; date: number; distance: number; area: number; seconds: number; source: 'gps' | 'gpx' };
const historyKey = 'citafuego:fitness:runs:v1';
const plansKey = 'citafuego:fitness:training:v1';
const decimals = new Intl.NumberFormat('es-PE', {maximumFractionDigits: 2});
const dateFormat = new Intl.DateTimeFormat('es-PE', {dateStyle: 'medium'});
const distanceLabel = (metres: number) => `${decimals.format(metres / 1000)} km`;
const areaLabel = (metres: number) => metres < 10_000
  ? `${decimals.format(Math.round(metres))} m²` : `${decimals.format(metres / 10_000)} ha`;
function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function useStoredList<T>(key: string) {
  const [list, setList] = useState<T[]>([]);
  const [storageLimited, setStorageLimited] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const raw: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
        if (Array.isArray(raw)) setList(raw);
        setStorageLimited(false);
      } catch {
        setStorageLimited(true);
      }
    };
    const pending = window.setTimeout(load, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) load();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearTimeout(pending);
      window.removeEventListener('storage', onStorage);
    };
  }, [key]);

  function store(next: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setStorageLimited(false);
    } catch {
      setStorageLimited(true);
    }
    setList(next);
  }

  return { list, store, storageLimited };
}

function RoutePlot({points, claimed, mode}: {points: TrackPoint[]; claimed: boolean; mode: string}) {
  const grid = useId();
  const coordinates = useMemo(() => {
    const projected = projectTrack(points);
    if (!projected.length) return [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const {x, y} of projected) {
      minX = Math.min(x, minX); maxX = Math.max(x, maxX);
      minY = Math.min(y, minY); maxY = Math.max(y, maxY);
    }
    const width = maxX - minX, height = maxY - minY;
    const scale = Math.min(430 / Math.max(width, 15), 224 / Math.max(height, 15));
    const stride = Math.max(1, Math.ceil(projected.length / 1200));
    return projected.filter((_, i) => i % stride === 0 || i === projected.length - 1)
      .map(({x, y}) => [260 + (x - minX - width / 2) * scale, 150 - (y - minY - height / 2) * scale]);
  }, [points]);
  const line = coordinates.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const start = coordinates[0], end = coordinates.at(-1);

  return <figure className={styles.plot}>
    <svg viewBox="0 0 520 300" role="img" aria-label={claimed ? 'Circuito cerrado con su superficie interior resaltada' : 'Trazado esquemático del recorrido'}>
      <defs><pattern id={grid} width="26" height="26" patternUnits="userSpaceOnUse">
        <path d="M 26 0 L 0 0 0 26" fill="none" stroke="#526353" strokeOpacity=".36"/>
      </pattern></defs>
      <rect width="520" height="300" fill={`url(#${grid})`} />
      {claimed && <polygon points={line} fill="#d8fa80" fillOpacity=".22" stroke="#d8fa80" strokeWidth="1" strokeDasharray="4 6"/>}
      {line && <polyline points={line} fill="none" stroke="#dcff81" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/>}
      {start && <circle cx={start[0]} cy={start[1]} r="9" fill="#121e17" stroke="#dcff81" strokeWidth="2"/>}
      {end && <circle cx={end[0]} cy={end[1]} r="4" fill="#fff"/>}
    </svg>
    <figcaption><span><i/> {mode}</span><span>Plano del recorrido <b>↑ N</b></span></figcaption>
    {!points.length && <span className={styles.plotEmpty}>Esperando la primera ubicación GPS…</span>}
  </figure>;
}

function RunningTracker() {
  const { list: history, store: storeHistory, storageLimited } = useStoredList<Summary>(historyKey);
  const [mode, setMode] = useState<'example' | 'gps' | 'gpx'>('example');
  const [points, setPoints] = useState<TrackPoint[]>(example);
  const [recording, setRecording] = useState(false);
  const [importing, setImporting] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState('');
  const capture = useRef<{watch: number; since: number; points: TrackPoint[]; hasGap: boolean} | null>(null);

  useEffect(() => () => {
    if (capture.current) navigator.geolocation.clearWatch(capture.current.watch);
    capture.current = null;
  }, []);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const run = capture.current;
      if (run) setSeconds(Math.floor((Date.now() - run.since) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [recording]);

  const result = useMemo(() => inspectTrack(points, interrupted), [points, interrupted]);
  const best = history.reduce((area, run) => Math.max(area, run.area), 0);

  function finish(message = '') {
    const run = capture.current;
    if (!run) return;
    navigator.geolocation.clearWatch(run.watch);
    capture.current = null;
    setRecording(false);
    setSeconds(Math.floor((Date.now() - run.since) / 1000));
    if (Date.now() - (run.points.at(-1)?.time ?? run.since) > 90_000) setInterrupted(true);
    setNotice(message || (run.points.length > 1 ? 'Registro finalizado. Revisa el resultado antes de guardarlo.' : 'No hubo suficientes puntos GPS. Puedes volver a intentarlo o importar una ruta.'));
  }

  function start() {
    if (capture.current || importing) return;
    if (!navigator.geolocation || !window.isSecureContext) {
      setNotice('El GPS necesita un navegador compatible y una conexión HTTPS. También puedes importar un GPX.');
      return;
    }
    setMode('gps'); setPoints([]); setSeconds(0); setInterrupted(false); setSaved(false);
    setNotice('Buscando señal GPS. Mantén esta pestaña en primer plano.');
    const run = {watch: -1, since: Date.now(), points: [] as TrackPoint[], hasGap: false};
    capture.current = run;
    setRecording(true);
    run.watch = navigator.geolocation.watchPosition(position => {
      if (capture.current !== run) return;
      const {latitude, longitude, accuracy} = position.coords;
      const point = {lat: latitude, lon: longitude, time: position.timestamp};
      if (!validPoint(point) || accuracy > 40) {
        setNotice('Señal imprecisa. Espera una lectura mejor en un espacio abierto.');
        return;
      }
      const previous = run.points.at(-1);
      if (previous) {
        const step = distanceBetween(previous, point);
        const gap = point.time - (previous.time ?? point.time);
        if (gap <= 0 || step < 5) return;
        if (gap <= 90_000 && step > 120 && step / (gap / 1000) > 11) return;
        if (gap > 90_000) {
          run.hasGap = true;
          setInterrupted(true);
        }
      }
      run.points.push(point);
      setPoints([...run.points]);
      setNotice(run.hasGap ? 'Registro activo · Se detectó un salto de señal.' : 'GPS activo · Mantén esta pestaña en primer plano.');
      if (run.points.length >= MAX_TRACK_POINTS) finish('Registro finalizado: se alcanzó el límite de puntos GPS.');
    }, error => {
      if (capture.current !== run) return;
      if (error.code === 1) {
        finish('El permiso de ubicación fue rechazado. Puedes habilitarlo en tu navegador o importar un GPX.');
        return;
      }
      setNotice('Sin una lectura GPS fiable. Buscando señal nuevamente…');
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }

  async function importTrack(file: File) {
    setImporting(true);
    try {
      if (file.size > 5_000_000) throw new Error('El GPX no puede superar 5 MB.');
      const route = parseTrackFile(await file.text());
      const startTime = route[0].time, endTime = route.at(-1)?.time;
      setPoints(route); setMode('gpx'); setSeconds(startTime && endTime && endTime > startTime ? Math.floor((endTime - startTime) / 1000) : 0);
      setInterrupted(false); setSaved(false); setNotice('GPX leído en este dispositivo. Revisa el resultado y guarda el registro si quieres conservarlo.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo leer el GPX.');
    } finally {
      setImporting(false);
    }
  }

  function saveRun() {
    if (mode === 'example' || recording || importing || saved || !result.distance) return;
    storeHistory([{id: crypto.randomUUID(), date: Date.now(), distance: result.distance, area: result.area, seconds, source: mode}, ...history].slice(0, 60));
    setSaved(true);
    setNotice('Registro añadido al historial.');
  }

  const pace = seconds && result.distance >= 100 ? `${clock(Math.round(seconds * 1000 / result.distance))} /km` : '—';

  return <>
    <section id="territorio" className={styles.arena} aria-labelledby="territory-title">
      <div className={styles.console}>
        <span className={styles.kicker}><InterfaceIcon name="compass"/> Territorio</span>
        <h2 id="territory-title">Tu ruta, tu terreno.</h2>
        <p>Corre al menos 350 m, vuelve al punto de partida y reclama la superficie dentro de tu circuito.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={recording ? () => finish() : start} disabled={importing}>{recording ? 'Terminar carrera' : 'Iniciar carrera GPS'}</button>
          <label className={styles.import}>Importar GPX<input type="file" accept=".gpx,application/gpx+xml" disabled={recording || importing} onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void importTrack(file);
          }}/></label>
        </div>
        <p className={styles.status} role="status">{notice || 'Prueba la vista de ejemplo antes de salir. El GPS se activa solo al iniciar.'}</p>
        <small>Modo personal · Las coordenadas se procesan en la pestaña. Solo se guardan los resúmenes en este navegador.</small>
      </div>
      <RoutePlot points={points} claimed={result.area > 0} mode={mode === 'example' ? 'Circuito de ejemplo' : recording ? 'Registro GPS' : mode === 'gpx' ? 'Ruta GPX' : 'Carrera GPS'} />
      <dl className={styles.metrics}>
        <div><dt>Distancia</dt><dd>{distanceLabel(result.distance)}</dd></div>
        <div><dt>{recording ? 'Al inicio' : 'Territorio estimado'}</dt><dd>{recording ? (result.gap === null ? '—' : `${Math.round(result.gap)} m`) : areaLabel(result.area)}</dd></div>
        <div><dt>Tiempo</dt><dd>{mode === 'example' || (!seconds && !recording) ? '—' : clock(seconds)}</dd></div>
        <div><dt>Ritmo medio</dt><dd>{pace}</dd></div>
      </dl>
      {mode !== 'example' && !recording && <div className={styles.outcome}>
        {result.issue ? <p>{problems[result.issue]}</p> : <p><strong>¡Territorio conquistado!</strong> Tu circuito encierra {areaLabel(result.area)}.</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={saved || importing || !result.distance} onClick={saveRun}>{saved ? 'Registro añadido' : 'Guardar carrera'}</button>
          <button type="button" className={styles.secondary} disabled={importing} onClick={() => {
            setMode('example'); setPoints(example); setNotice(''); setSeconds(0); setInterrupted(false);
          }}>Ver ejemplo</button>
        </div>
      </div>}
    </section>
    <section id="historial" className={styles.history} aria-labelledby="history-title">
      <div><h2 id="history-title">Tu historial</h2><p>Mejor territorio: <strong>{areaLabel(best)}</strong> · {history.length} {history.length === 1 ? 'carrera' : 'carreras'}</p></div>
      {storageLimited && <p role="alert">El navegador no permite guardar el historial de forma permanente. Los cambios duran hasta que cierres esta página.</p>}
      {history.length === 0 ? <p>Cuando guardes tu primera carrera, podrás comparar tus resultados aquí.</p> : <ul>
        {history.map(run => <li key={run.id}>
          <span><strong>{dateFormat.format(run.date)}</strong><small>{run.source.toUpperCase()} · {run.seconds ? clock(run.seconds) : 'Sin tiempo'}</small></span>
          <span><strong>{distanceLabel(run.distance)}</strong><small>{run.area ? areaLabel(run.area) : 'Sin territorio'}</small></span>
          <button type="button" className={styles.secondary} aria-label={`Eliminar carrera del ${dateFormat.format(run.date)} de ${distanceLabel(run.distance)}`} onClick={() => storeHistory(history.filter(item => item.id !== run.id))}>Eliminar</button>
        </li>)}
      </ul>}
    </section>
  </>;
}

const plans = [
  {
    id:'running', title:'Primeros 5 km', category:'Running · 4 semanas', icon:'compass',
    intro:'Tres salidas semanales, con un día de descanso entre ellas. Empieza con 5 min de caminata y acaba con otros 5 min suaves. Repite una semana si aún resulta exigente.',
    sessions:[
      ['6 × (1 min trote + 2 min caminata)', '7 × (1 min trote + 2 min caminata)', '6 × (2 min trote + 2 min caminata)'],
      ['5 × (3 min trote + 2 min caminata)', '6 × (3 min trote + 90 s caminata)', '4 × (5 min trote + 2 min caminata)'],
      ['3 × (7 min trote + 2 min caminata)', '2 × (10 min trote + 3 min caminata)', '20 min de trote suave, con pausas si las necesitas'],
      ['25 min de trote suave', '20 min fáciles + 4 aceleraciones cómodas de 20 s', 'Completa 5 km a ritmo cómodo; alterna trote y caminata si lo prefieres'],
    ],
  },
  {
    id:'strength', title:'Fuerza en casa', category:'Cuerpo completo · 3 sesiones', icon:'pillars',
    intro:'Deja un día entre sesiones. Haz 2 rondas con 60–90 s de descanso entre rondas y movimientos lentos. Puedes usar una silla estable como apoyo.',
    sessions:[
      ['8 sentadillas a una silla · 8 flexiones en pared · 10 puentes de glúteos', '8 bisagras de cadera · 8 zancadas asistidas por lado · 15 s de plancha', '10 sentadillas · 8 flexiones en pared · 8 bird-dogs por lado'],
    ],
  },
  {
    id:'mobility', title:'Movilidad para correr', category:'Recuperación · 3 sesiones', icon:'orbit',
    intro:'Dedica 5–8 minutos por bloque. Muévete despacio dentro de un rango cómodo, sin rebotes.',
    sessions:[
      ['Tobillos: 8 flexiones hacia delante y 8 círculos por lado', 'Caderas: 8 pasos laterales y 6 rotaciones controladas por lado', 'Vuelta a la calma: 5 min de caminata y 2 estiramientos suaves de gemelos de 20 s por lado'],
    ],
  },
] as const;

function TrainingPlans() {
  const [selected, setSelected] = useState(0);
  const [week, setWeek] = useState(0);
  const {list, store, storageLimited} = useStoredList<string>(plansKey);
  const plan = plans[selected];

  return <section id="entrenamiento" className={styles.training} aria-labelledby="training-title">
    <div className={styles.sectionLead}>
      <span className={styles.kicker}><InterfaceIcon name="chart"/> Entrenamiento</span>
      <h2 id="training-title">Elige tu próxima sesión.</h2>
      <p>Planes gratuitos de running, fuerza y movilidad, con progreso en este navegador.</p>
    </div>
    <div className={styles.planPicker} aria-label="Planes de entrenamiento" role="group">
      {plans.map((item, index) => <button key={item.id} type="button" aria-pressed={index === selected} onClick={() => {setSelected(index); setWeek(0);}}>
        <InterfaceIcon name={item.icon}/><span><strong>{item.title}</strong><small>{item.category}</small></span><InterfaceIcon name="right"/>
      </button>)}
    </div>
    <div className={styles.sessions}>
      <div>
        <h3>{plan.title}</h3><p>{plan.intro}</p>
        {plan.sessions.length > 1 && <div className={styles.weeks} aria-label="Semanas del plan" role="group">
          {plan.sessions.map((_, index) => <button key={index} type="button" aria-pressed={week === index} onClick={() => setWeek(index)}>Semana {index + 1}</button>)}
        </div>}
      </div>
      <div>
        <ul>
          {plan.sessions[week].map((session, index) => {
            const key = `${plan.id}:${week}:${index}`;
            const checked = list.includes(key);
            return <li key={key}><label>
              <input type="checkbox" checked={checked} onChange={() => store(checked ? list.filter(item => item !== key) : [...list, key])}/>
              <span><strong>Sesión {index + 1}</strong><small>{session}</small></span>
            </label></li>;
          })}
        </ul>
        {storageLimited && <p role="alert">El progreso no se puede guardar de forma permanente en este navegador.</p>}
      </div>
    </div>
  </section>;
}

export function FitnessStudio() {
  return <>
    <header className={styles.hero}>
      <div>
        <span className={styles.kicker}><InterfaceIcon name="orbit"/> CitaFuego Fitness</span>
        <h1>Cada paso<br/>cuenta.</h1>
        <p>Conquista terreno al correr. Entrena a tu ritmo. Vuelve por tu próximo récord.</p>
      </div>
      <nav aria-label="Secciones de Fitness">
        <a href="#territorio">Territorio <InterfaceIcon name="right"/></a>
        <a href="#historial">Historial <InterfaceIcon name="right"/></a>
        <a href="#entrenamiento">Entrenamientos <InterfaceIcon name="right"/></a>
      </nav>
    </header>
    <RunningTracker />
    <TrainingPlans />
  </>;
}
