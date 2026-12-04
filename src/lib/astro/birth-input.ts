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

export function offsetAtBirth(date: string, time: string | undefined, zone: string) {
  const { civil } = birthTimes({date,time,offset:0});
  const stamp = civil.getTime();
  const calendar = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
  });
  const wall = (at: number) => {
    const parts = Object.fromEntries(calendar.formatToParts(at).map(({type,value}) => [type, Number(value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  };
  const candidates = new Set([-1, 0, 1].map(day => {
    const around = stamp + day * 86_400_000;
    return wall(around) - around;
  }));
  const matches = [...candidates].filter(delta => wall(stamp - delta) === stamp);
  if (!matches.length) throw new Error('Esa hora civil no existió por un cambio de huso. Verifica la hora o usa el desfase UTC documentado.');
  if (matches.length > 1) throw new Error('Esa hora civil se repitió. Selecciona el desfase UTC manual usado al nacer.');
  if (matches[0] % 60_000 !== 0) throw new Error('La zona histórica usa segundos. Esta calculadora admite desfases en minutos.');
  return matches[0] / 60_000;
}
