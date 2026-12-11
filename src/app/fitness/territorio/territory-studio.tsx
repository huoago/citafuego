'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BONUS_COLORS, UNITS_PER_POINT } from '@/lib/fitness-points';
import { distanceBetween, type TrackPoint } from '@/lib/running-territory';
import { evaluateActivity, MAX_SAMPLES, MOVEMENT_LABELS, TERRITORY_COLORS, type Bounds, type Sample, type Territory } from '@/lib/territory-activity';
import { TerritoryMap } from './territory-map';
import styles from './territory.module.css';

const endpoint = '/api/fitness/territories';
const numbers = new Intl.NumberFormat('es-PE',{maximumFractionDigits:2});
const pointFormat = new Intl.NumberFormat('es-PE',{maximumFractionDigits:10});
const date = new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'America/Lima'});
const messages: Record<string,string> = {
  palette_locked:'Desbloquea esta paleta con tus puntos.',
  login:'Inicia sesión para participar.', unavailable:'El servicio del mapa no está disponible. Inténtalo nuevamente.',
  invalid:'Revisa el nombre, la señal GPS y el trazado del circuito.', wait:'Espera unos segundos antes de iniciar otro intento.',
  target_unavailable:'Este territorio ya no está disponible para el reto. Actualiza el mapa.',
  attempt:'Este registro expiró o ya se usó. Inicia otro recorrido.',
  boundary:'El límite del territorio no es válido o supera el área permitida de 500 ha.',
  protected:'El territorio está protegido durante siete días.',
  too_slow:'Tu velocidad media en movimiento debe superar la del titular.',
  coverage:'Repite el perímetro: debes cubrir ≥80 % del territorio y tu circuito no puede exceder 1,5 veces su área.',
  overlap:'La zona se cruza con un territorio existente. Selecciona ese territorio en el mapa para retarlo.',
};

async function send(body: object): Promise<{status:string;id?:string;rewardUnits?:number}> {
  try {
    const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    return await response.json();
  } catch {
    return {status:'unavailable'};
  }
}

function TerritoryForm({initial, publishing, busy, palette, onSave}: {
  initial?:Territory; publishing:boolean; busy:boolean; palette:boolean; onSave:(name:string,color:string)=>void;
}) {
  const [name,setName] = useState(initial?.name ?? '');
  const [color,setColor] = useState(initial?.color ?? TERRITORY_COLORS[0]);
  const [publish,setPublish] = useState(false);
  const basic = TERRITORY_COLORS.map((swatch,index)=>({color:swatch,name:['Naranja','Azul','Verde','Violeta','Rosa','Ocre'][index]}));
  const swatches = palette ? [...basic,...BONUS_COLORS] : basic;
  return <form className={styles.form} onSubmit={event => {
    event.preventDefault();
    if (!busy && name.trim().length >= 2 && (!publishing || publish)) onSave(name,color);
  }}>
    <label>Nombre del territorio<input required minLength={2} maxLength={40} value={name} onChange={event=>setName(event.target.value)} placeholder="Ej. Circuito del parque"/></label>
    <fieldset><legend>Color</legend><div className={styles.colors}>
      {swatches.map(swatch => <button key={swatch.color} aria-label={swatch.name} title={swatch.name} aria-pressed={swatch.color===color} type="button" onClick={()=>setColor(swatch.color)} style={{backgroundColor:swatch.color}}/>)}
    </div></fieldset>
    {publishing && <label className={styles.consent}><input type="checkbox" checked={publish} onChange={event=>setPublish(event.target.checked)} required/>Acepto publicar este contorno aproximado en el mapa.</label>}
    <button className={styles.primary} disabled={busy||name.trim().length<2||(publishing&&!publish)}>{publishing?'Publicar territorio':'Guardar nombre y color'}</button>
  </form>;
}

export function TerritoryStudio() {
  const [bounds,setBounds] = useState<Bounds|null>(null);
  const [focus,setFocus] = useState<TrackPoint|null>(null);
  const [areas,setAreas] = useState<Territory[]>([]);
  const [selected,setSelected] = useState<string|null>(null);
  const [authenticated,setAuthenticated] = useState<boolean|null>(null);
  const [clock,setClock] = useState(0);
  const [mapNotice,setMapNotice] = useState('');
  const [notice,setNotice] = useState('');
  const [palette,setPalette] = useState(false);
  const [pending,setPending] = useState(false);
  const [active,setActive] = useState(false);
  const [samples,setSamples] = useState<Sample[]>([]);
  const [attempt,setAttempt] = useState<{id:string;target:string|null}|null>(null);
  const [refresh,setRefresh] = useState(0);
  const [confirmRelease,setConfirmRelease] = useState(false);
  const watch = useRef<number|null>(null);
  const raw = useRef<Sample[]>([]);
  const gate = useRef(false);
  const metrics = useMemo(() => evaluateActivity(samples),[samples]);
  const zone = areas.find(item=>item.id===selected);
  const protectedNow = Boolean(zone && Date.parse(zone.protectedUntil)>clock);

  useEffect(() => () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
  },[]);

  useEffect(() => {
    if (!bounds) return;
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      const run = new AbortController();
      controller = run;
      const params = new URLSearchParams(Object.entries(bounds).map(([key,value])=>[key,String(value)]));
      try {
        const response = await fetch(endpoint + '?' + params.toString(),{signal:run.signal,cache:'no-store'});
        if (!response.ok) throw new Error();
        const result = await response.json() as {authenticated:boolean;territories:Territory[];serverTime?:number};
        if (!run.signal.aborted) {
          setAuthenticated(result.authenticated);
          setAreas(result.territories);
          setClock(result.serverTime ?? Date.now());
          setMapNotice('');
        }
      } catch {
        if (!run.signal.aborted) setMapNotice('No pudimos actualizar los territorios. El mapa volverá a intentarlo.');
      }
    };
    const soon = window.setTimeout(()=>void load(),250);
    const polling = window.setInterval(()=> {if (document.visibilityState==='visible') void load();},12_000);
    return () => { window.clearTimeout(soon);window.clearInterval(polling);controller?.abort(); };
  },[bounds,refresh]);

  useEffect(() => {
    if (!authenticated) return;
    const controller=new AbortController();
    void fetch('/api/fitness/points',{signal:controller.signal}).then(response=>response.ok?response.json():null)
      .then(result=>{if (!controller.signal.aborted) setPalette(result?.palette===true);}).catch(()=>{});
    return ()=>controller.abort();
  },[authenticated]);

  function stop() {
    if (watch.current!==null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setActive(false);
  }

  async function start(target: string|null) {
    if (gate.current || watch.current!==null) return;
    if (!navigator.geolocation || !window.isSecureContext) {setNotice('El registro requiere GPS y HTTPS.');return;}
    gate.current = true;
    setPending(true);
    setNotice('Preparando el registro…');
    const result = await send({action:'start',target});
    gate.current = false;
    setPending(false);
    if (result.status!=='ok'||!result.id) {setNotice(messages[result.status] ?? messages.unavailable);return;}
    setAttempt({id:result.id,target});
    setSamples([]);
    raw.current = [];
    setActive(true);
    setNotice('Buscando el primer punto GPS con precisión suficiente…');
    watch.current = navigator.geolocation.watchPosition(position=>{
      const {latitude,longitude,accuracy} = position.coords;
      const next = {lat:latitude,lon:longitude,accuracy:Math.round(accuracy),time:Math.round(position.timestamp)};
      if (!Number.isFinite(next.lat)||!Number.isFinite(next.lon)||next.accuracy>35||Math.abs(next.lat)>85) {
        setNotice('Señal imprecisa. Espera una lectura mejor al aire libre.');return;
      }
      const previous = raw.current.at(-1);
      if (previous && (next.time-previous.time<3000||distanceBetween(previous,next)<5)) return;
      raw.current.push(next);
      setSamples([...raw.current]);
      setNotice('GPS activo · Mantén la pestaña en primer plano.');
      if (raw.current.length>=MAX_SAMPLES) {stop();setNotice('Se alcanzó el límite de puntos. Revisa el recorrido.');}
    },error=>{
      if(error.code===1){stop();setAttempt(null);setNotice('Autoriza la ubicación en tu navegador para registrar el circuito.');}
      else setNotice('No hay una lectura GPS fiable. Esperando señal…');
    },{enableHighAccuracy:true,maximumAge:0,timeout:15_000});
  }

  function locateMe() {
    if (!navigator.geolocation) {setNotice('Este navegador no permite solicitar la ubicación.');return;}
    navigator.geolocation.getCurrentPosition(position=>setFocus({lat:position.coords.latitude,lon:position.coords.longitude}),
      ()=>setNotice('No se pudo centrar el mapa en tu ubicación.'),{timeout:9000,maximumAge:30000});
  }

  async function persist(body:object) {
    if (gate.current) return;
    gate.current = true;
    setPending(true);
    const result = await send(body);
    gate.current = false;
    setPending(false);
    if (result.status!=='ok') {setNotice(messages[result.status] ?? messages.unavailable);return;}
    setNotice(result.rewardUnits === undefined ? 'Mapa actualizado.' : result.rewardUnits > 0
      ? `¡Territorio conquistado! Ganaste ${pointFormat.format(result.rewardUnits/UNITS_PER_POINT)} puntos.`
      : 'Territorio conquistado. Esta conquista quedó fuera de las reglas de recompensa.');
    setConfirmRelease(false);
    setAttempt(null);
    setSamples([]);
    setSelected(result.id ?? null);
    setRefresh(value=>value+1);
  }

  function select(id:string) {
    if (!active && !attempt && !pending) {
      setSelected(id);
      setConfirmRelease(false);
      setNotice('');
    }
  }

  return <section className={styles.workbench} aria-label="Mapa y control de conquista">
    <div className={styles.mapPanel}>
      <div className={styles.mapBar}><strong>Mapa de territorios</strong><button type="button" onClick={locateMe}>Mi ubicación</button></div>
      <TerritoryMap areas={areas} selected={selected} track={samples} locate={focus} onBounds={setBounds} onSelect={select} onError={()=>setMapNotice('No se pudo cargar el mapa.')}/>
      {mapNotice && <p className={styles.mapNotice} role="status">{mapNotice}</p>}
      <details className={styles.areaList}>
        <summary>Territorios visibles ({areas.length})</summary>
        {areas.length ? <ul>{areas.map(item=><li key={item.id}><button type="button" disabled={active||Boolean(attempt)||pending} onClick={()=>select(item.id)}>
          <i style={{backgroundColor:item.color}}/> {item.name}
        </button></li>)}</ul> : <p>Aún no hay territorios en esta vista.</p>}
      </details>
    </div>
    <div className={styles.control}>
      <span className={styles.eyebrow}>TERRITORIO EN VIVO</span>
      <Link href="/fitness/puntos">Puntos y recompensas →</Link>
      <h2>{attempt?.target?'Reto de territorio':zone?.name ?? 'Tu próxima vuelta'}</h2>
      {zone && !attempt && <div className={styles.zone}>
        <p><strong>{MOVEMENT_LABELS[zone.mode]}</strong> · {numbers.format(zone.speed)} km/h · {numbers.format(zone.area/10_000)} ha</p>
        <p>{protectedNow?`Protegido hasta el ${date.format(new Date(zone.protectedUntil))} (Lima)`:'Disponible para un reto'}{zone.mine?' · Territorio propio':''}</p>
      </div>}
      {authenticated===false && <p><Link className={styles.primary} href="/iniciar-sesion">Iniciar sesión para jugar</Link></p>}
      {authenticated===null && <p>Conectando con el mapa…</p>}
      {authenticated && zone?.mine && !attempt && <>
        <TerritoryForm key={zone.id} initial={zone} publishing={false} busy={pending} palette={palette} onSave={(name,color)=>void persist({action:'edit',id:zone.id,name,color})}/>
        {confirmRelease ? <div className={styles.controls}><span>¿Quitar este territorio del mapa?</span>
          <button type="button" disabled={pending} onClick={()=>void persist({action:'release',id:zone.id})}>Sí, liberar</button>
          <button type="button" onClick={()=>setConfirmRelease(false)}>Cancelar</button>
        </div>:<button type="button" onClick={()=>setConfirmRelease(true)}>Liberar territorio</button>}
      </>}
      {authenticated && !attempt && <div className={styles.controls}>
        {zone && !zone.mine && !protectedNow && <button className={styles.primary} type="button" disabled={pending} onClick={()=>void start(zone.id)}>Retar este territorio</button>}
        <button className={!zone?styles.primary:undefined} type="button" disabled={pending} onClick={()=>void start(null)}>Conquistar zona libre</button>
        {zone && <button type="button" onClick={()=>{setSelected(null);setConfirmRelease(false);}}>Cerrar ficha</button>}
      </div>}
      {attempt && <>
        <dl className={styles.metrics}>
          <div><dt>Distancia</dt><dd>{numbers.format(metrics.distance/1000)} km</dd></div>
          <div><dt>Velocidad en movimiento</dt><dd>{numbers.format(metrics.speed)} km/h</dd></div>
          <div><dt>Modo estimado</dt><dd>{metrics.moving ? MOVEMENT_LABELS[metrics.mode] : '—'}</dd></div>
          <div><dt>{active?'Hasta el inicio':'Área estimada'}</dt><dd>{active ? metrics.circuit.gap===null?'—':`${Math.round(metrics.circuit.gap)} m` : `${numbers.format(metrics.circuit.area/10_000)} ha`}</dd></div>
        </dl>
        {active ? <button className={styles.primary} type="button" onClick={()=>{stop();setNotice('Registro finalizado. Revisa tu circuito.');}}>Terminar recorrido</button> : <>
          {metrics.ready
            ? <TerritoryForm key={attempt.id} publishing busy={pending} palette={palette} onSave={(name,color)=>void persist({action:'claim',attempt:attempt.id,samples,name,color,publish:true})}/>
            : <p>El recorrido no cumple los requisitos. Revisa que hayas cerrado la vuelta, mantenido señal GPS y registrado al menos 9 puntos y 40 segundos en movimiento.</p>}
          <button type="button" disabled={pending} onClick={()=>{setAttempt(null);setSamples([]);setNotice('');}}>Descartar recorrido</button>
        </>}
      </>}
      {notice&&<p className={styles.notice} role="status">{notice}</p>}
      <p className={styles.tip}>Tu posición en vivo es privada. Otros jugadores solo verán el territorio que decidas publicar.</p>
    </div>
  </section>;
}
