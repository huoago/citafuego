'use client';
// Shared browser-local tool engines: Web Crypto randomness + date/calendar math.
// No server, no paid AI, no external API.

const randomSpace = 2 ** 32;

export function cryptoIndex(maxExclusive: number): number {
  if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > randomSpace) throw new Error('range');
  const limit = randomSpace - randomSpace % maxExclusive;
  const sample = new Uint32Array(1);
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= limit);
  return sample[0] % maxExclusive;
}

export function pick<T>(arr: readonly T[]): T {
  return arr[cryptoIndex(arr.length)];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = cryptoIndex(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickN<T>(arr: readonly T[], n: number): T[] {
  return shuffle(arr).slice(0, Math.min(n, arr.length));
}

// Random grouping with constraint validation (no infinite loop).
export type GroupResult = { groups: string[][]; rest: string[] };

export function makeGroups(names: string[], opts: { mode: 'count' | 'size'; value: number }): GroupResult | { error: string } {
  const items = names.map((n) => n.trim()).filter(Boolean);
  if (!Number.isSafeInteger(opts.value) || opts.value < 1 || opts.value > 50) return { error: 'cantidad_invalida' };
  if (items.length < 2) return { error: 'necesitas_al_menos_2' };
  const shuffled = shuffle(items);
  const n = shuffled.length;
  let groups: string[][];
  if (opts.mode === 'count') {
    const count = Math.max(1, Math.min(opts.value, n));
    groups = Array.from({ length: count }, () => [] as string[]);
    shuffled.forEach((name, i) => groups[i % count].push(name));
  } else {
    const size = Math.max(1, Math.min(opts.value, n));
    groups = [];
    for (let i = 0; i < n; i += size) groups.push(shuffled.slice(i, i + size));
  }
  return { groups, rest: [] };
}

// --- Date math (all local browser time; documented) ---

export function daysBetween(a: Date, b: Date): number {
  const ordinal = (date: Date) => {
    const utc = new Date(0);
    utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    return utc.getTime() / 86_400_000;
  };
  return ordinal(b) - ordinal(a);
}

export function startOfDay(d: Date): Date {
  const local = new Date(0);
  local.setHours(0, 0, 0, 0);
  local.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
  return local;
}

function anniversaryInYear(event: Date, year: number) {
  const result = startOfDay(event);
  result.setFullYear(year);
  if (result.getMonth() !== event.getMonth()) result.setDate(0);
  return result;
}

export function anniversary(relationshipDate: Date, today: Date = new Date()) {
  const now = startOfDay(today);
  const totalDays = daysBetween(relationshipDate, now);
  const year = now.getFullYear();
  const thisYear = anniversaryInYear(relationshipDate, year);
  const occurred = thisYear <= now;
  const years = year - relationshipDate.getFullYear() - (occurred ? 0 : 1);
  const nextDate = thisYear < now ? anniversaryInYear(relationshipDate, year + 1) : thisYear;
  return { totalDays, years, daysToNext: daysBetween(now, nextDate), nextDate };
}

export function age(birth: Date, today: Date = new Date()) {
  const { years, daysToNext } = anniversary(birth, today);
  return { years, daysToNext };
}

export function countdown(target: Date, today: Date = new Date()) {
  const diff = target.getTime() - today.getTime();
  return { days: Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24))), totalSeconds: Math.max(0, Math.floor(diff / 1000)) };
}

// --- Western zodiac ---
export type Zodiac = { name: string; emoji: string; element: string; symbol: string; start: [number, number]; end: [number, number] };

export const ZODIAC: readonly Zodiac[] = [
  { name: 'Aries', emoji: '♈', element: 'Fuego', symbol: '♈', start: [3, 21], end: [4, 19] },
  { name: 'Tauro', emoji: '♉', element: 'Tierra', symbol: '♉', start: [4, 20], end: [5, 20] },
  { name: 'Géminis', emoji: '♊', element: 'Aire', symbol: '♊', start: [5, 21], end: [6, 20] },
  { name: 'Cáncer', emoji: '♋', element: 'Agua', symbol: '♋', start: [6, 21], end: [7, 22] },
  { name: 'Leo', emoji: '♌', element: 'Fuego', symbol: '♌', start: [7, 23], end: [8, 22] },
  { name: 'Virgo', emoji: '♍', element: 'Tierra', symbol: '♍', start: [8, 23], end: [9, 22] },
  { name: 'Libra', emoji: '♎', element: 'Aire', symbol: '♎', start: [9, 23], end: [10, 22] },
  { name: 'Escorpio', emoji: '♏', element: 'Agua', symbol: '♏', start: [10, 23], end: [11, 21] },
  { name: 'Sagitario', emoji: '♐', element: 'Fuego', symbol: '♐', start: [11, 22], end: [12, 21] },
  { name: 'Capricornio', emoji: '♑', element: 'Tierra', symbol: '♑', start: [12, 22], end: [1, 19] },
  { name: 'Acuario', emoji: '♒', element: 'Aire', symbol: '♒', start: [1, 20], end: [2, 18] },
  { name: 'Piscis', emoji: '♓', element: 'Agua', symbol: '♓', start: [2, 19], end: [3, 20] },
] as const;

export function zodiacFromDate(month: number, day: number): Zodiac {
  const date = (m: number, d: number) => (m - 1) * 100 + d;
  const v = date(month, day);
  for (const z of ZODIAC) {
    const s = date(z.start[0], z.start[1]);
    const e = date(z.end[0], z.end[1]);
    if (s <= e) { if (v >= s && v <= e) return z; }
    else if (v >= s || v <= e) return z;
  }
  return ZODIAC[0];
}

// --- Chinese zodiac + 5 elements (Wu Xing) ---
export const CHINESE_ZODIAC = ['Rata', 'Buey', 'Tigre', 'Conejo', 'Dragón', 'Serpiente', 'Caballo', 'Cabra', 'Mono', 'Gallo', 'Perro', 'Cerdo'] as const;
export const WU_XING = ['Madera', 'Fuego', 'Tierra', 'Metal', 'Agua'] as const;
export const STEMS = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'] as const;
export const BRANCHES = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'] as const;

// Chinese zodiac by year uses the lunar new year boundary; documented approximation:
// we use the year only and note the exact boundary is the Lunar New Year.
export function chineseZodiac(year: number): string {
  return CHINESE_ZODIAC[((year - 4) % 12 + 12) % 12];
}
export function yearStemBranch(year: number): { stem: string; branch: string } {
  const stem = STEMS[((year - 4) % 10 + 10) % 10];
  const branch = BRANCHES[((year - 4) % 12 + 12) % 12];
  return { stem, branch };
}

// --- Numerology ---
export function lifePathNumber(birth: Date): number {
  const digits = [birth.getFullYear(), birth.getMonth() + 1, birth.getDate()].join('');
  let sum = digits.split('').reduce((a, c) => a + Number(c), 0);
  while (sum > 9 && ![11, 22, 33].includes(sum)) {
    sum = String(sum).split('').reduce((a, c) => a + Number(c), 0);
  }
  return sum;
}
export function nameNumber(name: string): number {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '');
  let sum = 0;
  for (const ch of letters) sum += ((ch.charCodeAt(0) - 65) % 9) + 1;
  while (sum > 9 && ![11, 22, 33].includes(sum)) sum = String(sum).split('').reduce((a, c) => a + Number(c), 0);
  return sum;
}
