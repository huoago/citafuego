// Zodiac + Chinese zodiac compatibility (traditional pairing matrix).
// Entertainment/cultural use only — not a scientific assessment.
import { ZODIAC, CHINESE_ZODIAC } from '@/lib/tools/engine';

// Western zodiac compatibility by element harmony (same + fire-air + earth-water).
const ELEMENTS: Record<string, string> = {
  Aries: 'Fuego', Tauro: 'Tierra', 'Géminis': 'Aire', 'Cáncer': 'Agua', Leo: 'Fuego', Virgo: 'Tierra',
  Libra: 'Aire', Escorpio: 'Agua', Sagitario: 'Fuego', Capricornio: 'Tierra', Acuario: 'Aire', Piscis: 'Agua',
} as const;

function elementCompat(a: string, b: string): { score: number; text: string } {
  const ea = ELEMENTS[a] ?? ''; const eb = ELEMENTS[b] ?? '';
  if (a === b) return { score: 92, text: 'Misma energía: gran afinidad y entendimiento mutuo.' };
  const fireAir = (ea === 'Fuego' && eb === 'Aire') || (ea === 'Aire' && eb === 'Fuego');
  const earthWater = (ea === 'Tierra' && eb === 'Agua') || (ea === 'Agua' && eb === 'Tierra');
  if (fireAir) return { score: 88, text: 'Fuego y Aire se avivan: relación dinámica y estimulante.' };
  if (earthWater) return { score: 86, text: 'Tierra y Agua se nutren: vínculo estable y afectuoso.' };
  return { score: 70, text: 'Elementos distintos: el reto está en complementar diferencias.' };
}

export function zodiacCompatibility(a: string, b: string) {
  const base = elementCompat(a, b);
  return { ...base, a, b, note: 'Compatibilidad tradicional por elementos. Entretenimiento, no es medición psicológica.' };
}

export const ZODIAC_NAMES = ZODIAC.map((z) => z.name);

// Chinese zodiac compatibility via the 6 harmonious groups (三合/六合 simplified by triad).
const TRIADS: readonly string[][] = [
  ['Rata', 'Dragón', 'Mono'],
  ['Buey', 'Serpiente', 'Gallo'],
  ['Tigre', 'Caballo', 'Perro'],
  ['Conejo', 'Cabra', 'Cerdo'],
];
const SIX_HARMONY: readonly [string, string][] = [
  ['Rata', 'Buey'], ['Tigre', 'Cerdo'], ['Conejo', 'Perro'], ['Dragón', 'Gallo'], ['Serpiente', 'Mono'], ['Caballo', 'Cabra'],
];
export function chineseZodiacCompatibility(a: string, b: string) {
  if (a === b) return { score: 85, text: 'Mismo signo: comprensión natural, aunque pueden chocar por igualdad.' };
  const triad = TRIADS.find((t) => t.includes(a) && t.includes(b));
  if (triad) return { score: 90, text: 'Pertenecen al mismo grupo armonioso (三合): gran compatibilidad.' };
  const six = SIX_HARMONY.find((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
  if (six) return { score: 95, text: 'Pareja de armonía secreta (六合): complemento ideal tradicional.' };
  return { score: 68, text: 'Sin grupo en común en la tradición: el vínculo requiere más entendimiento.' };
}
export const CHINESE_ZODIAC_NAMES = [...CHINESE_ZODIAC] as string[];
