// Wu Xing (five elements), Yin/Yang and the eight trigrams (Bagua).
// Public-domain traditional content; presented as cultural information.
export const WU_XING_ES = ['Madera', 'Fuego', 'Tierra', 'Metal', 'Agua'] as const;
export const WU_XING_ZH = ['木', '火', '土', '金', '水'] as const;

// 相生 generating cycle: each element generates the next (clockwise).
export const WU_XING_SHENG: readonly [string, string][] = [
  ['Madera', 'Fuego'], ['Fuego', 'Tierra'], ['Tierra', 'Metal'], ['Metal', 'Agua'], ['Agua', 'Madera'],
];
// 相克 overcoming cycle: each element controls the one two steps ahead.
export const WU_XING_KE: readonly [string, string][] = [
  ['Madera', 'Tierra'], ['Tierra', 'Agua'], ['Agua', 'Fuego'], ['Fuego', 'Metal'], ['Metal', 'Madera'],
];

export function wuxingRelation(a: string, b: string): string {
  if (WU_XING_SHENG.some(([x, y]) => x === a && y === b)) return `${a} genera ${b} (相生)`;
  if (WU_XING_KE.some(([x, y]) => x === a && y === b)) return `${a} controla ${b} (相克)`;
  if (a === b) return `${a} es igual a ${b}`;
  return `Sin relación directa entre ${a} y ${b}`;
}

export type Trigram = { name: string; zh: string; symbol: string; nature: string; element: string; direction: string };

// 先天八卦 (Earlier Heaven) arrangement, public-domain.
export const BAGUA_XIAN_TIAN: readonly Trigram[] = [
  { name: 'Qian', zh: '乾', symbol: '☰', nature: 'Cielo', element: 'Metal', direction: 'Sur' },
  { name: 'Dui', zh: '兑', symbol: '☱', nature: 'Lago', element: 'Metal', direction: 'Sureste' },
  { name: 'Li', zh: '离', symbol: '☲', nature: 'Fuego', element: 'Fuego', direction: 'Este' },
  { name: 'Zhen', zh: '震', symbol: '☳', nature: 'Trueno', element: 'Madera', direction: 'Noreste' },
  { name: 'Xun', zh: '巽', symbol: '☴', nature: 'Viento', element: 'Madera', direction: 'Suroeste' },
  { name: 'Kan', zh: '坎', symbol: '☵', nature: 'Agua', element: 'Agua', direction: 'Oeste' },
  { name: 'Gen', zh: '艮', symbol: '☶', nature: 'Montaña', element: 'Tierra', direction: 'Noroeste' },
  { name: 'Kun', zh: '坤', symbol: '☷', nature: 'Tierra', element: 'Tierra', direction: 'Norte' },
];

export const YIN_YANG = { yin: { name: 'Yin', zh: '阴', traits: 'Receptivo, quietud, luna, femenino, interior' }, yang: { name: 'Yang', zh: '阳', traits: 'Activo, movimiento, sol, masculino, exterior' } } as const;

export const BAGUA_HOU_TIAN: readonly Trigram[] = [
  { name: 'Li', zh: '离', symbol: '☲', nature: 'Fuego', element: 'Fuego', direction: 'Sur' },
  { name: 'Kun', zh: '坤', symbol: '☷', nature: 'Tierra', element: 'Tierra', direction: 'Suroeste' },
  { name: 'Dui', zh: '兑', symbol: '☱', nature: 'Lago', element: 'Metal', direction: 'Oeste' },
  { name: 'Qian', zh: '乾', symbol: '☰', nature: 'Cielo', element: 'Metal', direction: 'Noroeste' },
  { name: 'Kan', zh: '坎', symbol: '☵', nature: 'Agua', element: 'Agua', direction: 'Norte' },
  { name: 'Gen', zh: '艮', symbol: '☶', nature: 'Montaña', element: 'Tierra', direction: 'Noreste' },
  { name: 'Zhen', zh: '震', symbol: '☳', nature: 'Trueno', element: 'Madera', direction: 'Este' },
  { name: 'Xun', zh: '巽', symbol: '☴', nature: 'Viento', element: 'Madera', direction: 'Sureste' },
];
