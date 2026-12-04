import { useState, useSyncExternalStore } from 'react';
import { birthDateMax, birthDateMin, offsetAtBirth, offsetLabel, type BirthInput } from '@/lib/astro/birth-input';
import { SiteText } from '@/components/site-language';

const offsets = Array.from({ length: 105 }, (_, index) => index * 15 - 720);
const subscribe = () => () => {};
const zones = ['America/Lima','America/Bogota','America/Mexico_City','America/Sao_Paulo','America/New_York','Europe/Madrid','Asia/Shanghai','UTC'];
const dateLabel = {es:'Fecha de nacimiento',en:'Birth date',pt:'Data de nascimento',zh:'出生日期'};
const zoneLabel = {es:'Zona horaria al nacer',en:'Birth time zone',pt:'Fuso horário ao nascer',zh:'出生地时区'};

export function useAstroBrowserReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function BirthFields({ prefix, timeRequired = false, offset = -300, defaultZone = 'America/Lima' }: { prefix: string; timeRequired?: boolean; offset?: number; defaultZone?: string }) {
  const [selection, setSelection] = useState<{ preset: string; zone: string }>();
  const zone = selection?.preset === defaultZone ? selection.zone : defaultZone;
  const timeLabel = timeRequired ? {es:'Hora de nacimiento',en:'Birth time',pt:'Hora de nascimento',zh:'出生时间'} : {es:'Hora de nacimiento (opcional)',en:'Birth time (optional)',pt:'Hora de nascimento (opcional)',zh:'出生时间（选填）'};
  return <div className="astroFields">
    <label><SiteText copy={dateLabel}/><input name={`${prefix}-date`} type="date" min={birthDateMin} max={birthDateMax} required /></label>
    <label><SiteText copy={timeLabel}/><input name={`${prefix}-time`} type="time" required={timeRequired} /></label>
    <label><SiteText copy={zoneLabel}/><select name={`${prefix}-zone`} value={zone} onChange={event => setSelection({ preset:defaultZone, zone:event.target.value })}>
      {zones.map(zone => <option key={zone}>{zone}</option>)}<option value="manual">UTC ± (manual)</option>
    </select></label>
    {zone === 'manual' && <label>Desfase UTC al nacer <select name={`${prefix}-offset`} key={offset} defaultValue={offset}>
      {offsets.map(minutes => <option key={minutes} value={minutes}>{offsetLabel(minutes)}</option>)}
    </select></label>}
  </div>;
}

export function readBirthFields(data: FormData, prefix: string): BirthInput {
  const date = String(data.get(`${prefix}-date`));
  const time = String(data.get(`${prefix}-time`) || '');
  const zone = String(data.get(`${prefix}-zone`));
  return { date, time, offset: zone === 'manual' ? Number(data.get(`${prefix}-offset`)) : offsetAtBirth(date, time, zone) };
}
