import { useSyncExternalStore } from 'react';
import { birthDateMax, birthDateMin, offsetLabel, type BirthInput } from '@/lib/astro/birth-input';

const offsets = Array.from({ length: 105 }, (_, index) => index * 15 - 720);
const subscribe = () => () => {};

export function useAstroBrowserReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function BirthFields({ prefix, timeRequired = false, offset = -300 }: { prefix: string; timeRequired?: boolean; offset?: number }) {
  return <div className="astroFields">
    <label>Fecha de nacimiento <input name={`${prefix}-date`} type="date" min={birthDateMin} max={birthDateMax} required /></label>
    <label>Hora de nacimiento{timeRequired ? '' : ' (opcional)'} <input name={`${prefix}-time`} type="time" required={timeRequired} /></label>
    <label>Desfase UTC al nacer <select name={`${prefix}-offset`} key={offset} defaultValue={offset}>
      {offsets.map(minutes => <option key={minutes} value={minutes}>{offsetLabel(minutes)}</option>)}
    </select></label>
  </div>;
}

export function readBirthFields(data: FormData, prefix: string): BirthInput {
  return { date: String(data.get(`${prefix}-date`)), time: String(data.get(`${prefix}-time`) || ''), offset: Number(data.get(`${prefix}-offset`)) };
}
