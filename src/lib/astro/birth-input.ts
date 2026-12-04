export const birthDateMin = '1901-01-01';
export const birthDateMax = '2099-12-31';

export type BirthInput = { date: string; time?: string; offset: number };

export function birthTimes({ date, time, offset }: BirthInput) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < birthDateMin || date > birthDateMax) {
    throw new Error('Ingresa una fecha válida entre 1901 y 2099.');
  }
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Ingresa una hora válida.');
  if (!Number.isInteger(offset) || offset < -720 || offset > 840) throw new Error('Selecciona un desfase UTC válido.');
  // A UTC Date here first represents wall-clock components, before applying the offset.
  const civil = new Date(`${date}T${time || '12:00'}:00Z`);
  if (!Number.isFinite(civil.getTime()) || civil.toISOString().slice(0, 10) !== date) {
    throw new Error('Ingresa una fecha válida.');
  }
  return { civil, instant: new Date(civil.getTime() - offset * 60_000) };
}

export function offsetLabel(minutes: number) {
  const hours = Math.floor(Math.abs(minutes) / 60).toString().padStart(2, '0');
  const remainder = (Math.abs(minutes) % 60).toString().padStart(2, '0');
  return `UTC${minutes < 0 ? '-' : '+'}${hours}:${remainder}`;
}
