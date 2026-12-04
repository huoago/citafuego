// I Ching coin toss (三枚铜钱起卦): real algorithm, 3 coins × 6 throws.
// Line values: 6=老阴(changing yin), 7=少阳(yang), 8=少阴(yin), 9=老阳(changing yang).
// 本卦 (base hexagram) from line values; 变卦 (changed) from flipping moving lines (6,9).
import { BAGUA_XIAN_TIAN } from './wuxing.ts';

export type Line = 6 | 7 | 8 | 9;

function lineFromCoins(tails: number): Line {
  if (tails === 3) return 6; // 老阴
  if (tails === 2) return 7; // 少阳
  if (tails === 1) return 8; // 少阴
  return 9; // 老阳
}

export function tossCoin(): 0 | 1 {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] & 1) as 0 | 1;
}

export type Toss = { lines: Line[]; base: number[]; changed: number[]; moving: number };

export function tossSixLines(): Toss {
  const lines: Line[] = [];
  for (let i = 0; i < 6; i++) lines.push(lineFromCoins(tossCoin() + tossCoin() + tossCoin()));
  return resolveLines(lines);
}

export function resolveLines(lines: Line[]): Toss {
  if (lines.length !== 6 || lines.some(line => ![6, 7, 8, 9].includes(line))) throw new Error('Ingresa seis líneas de 6 a 9, desde abajo.');
  const base = lines.map((l) => (l === 7 || l === 9 ? 1 : 0)); // yang=1, yin=0
  const changed = lines.map((l, i) => (l === 6 || l === 9 ? (base[i] ^ 1) : base[i]));
  return { lines, base, changed, moving: lines.filter((l) => l === 6 || l === 9).length };
}

const TRIGRAM_BITS: Record<string, string> = { Qian: '111', Dui: '110', Li: '101', Zhen: '100', Xun: '011', Kan: '010', Gen: '001', Kun: '000' };
const TRIGRAM_BY_BITS: Record<string, typeof BAGUA_XIAN_TIAN[number]> = {};
for (const t of BAGUA_XIAN_TIAN) TRIGRAM_BY_BITS[TRIGRAM_BITS[t.name]] = t;

export function trigramsFromLines(lines: number[]): { upper: typeof BAGUA_XIAN_TIAN[number]; lower: typeof BAGUA_XIAN_TIAN[number] } {
  const lower = TRIGRAM_BY_BITS[lines.slice(0, 3).join('')] ?? BAGUA_XIAN_TIAN[0];
  const upper = TRIGRAM_BY_BITS[lines.slice(3, 6).join('')] ?? BAGUA_XIAN_TIAN[0];
  return { upper, lower };
}

// Received King Wen order, indexed by lower trigram (row) and upper trigram (column).
const matrix = [
  [1, 43, 14, 34, 9, 5, 26, 11], [10, 58, 38, 54, 61, 60, 41, 19],
  [13, 49, 30, 55, 37, 63, 22, 36], [25, 17, 21, 51, 42, 3, 27, 24],
  [44, 28, 50, 32, 57, 48, 18, 46], [6, 47, 64, 40, 59, 29, 4, 7],
  [33, 31, 56, 62, 53, 39, 52, 15], [12, 45, 35, 16, 20, 8, 23, 2],
] as const;

const names = [
  ['乾','Lo creativo'], ['坤','Lo receptivo'], ['屯','Dificultad inicial'], ['蒙','Aprendizaje'], ['需','La espera'], ['訟','El conflicto'], ['師','El ejército'], ['比','La unión'],
  ['小畜','La pequeña acumulación'], ['履','El proceder'], ['泰','La paz'], ['否','El estancamiento'], ['同人','La comunidad'], ['大有','La gran posesión'], ['謙','La modestia'], ['豫','El entusiasmo'],
  ['隨','El seguimiento'], ['蠱','Reparar lo deteriorado'], ['臨','El acercamiento'], ['觀','La contemplación'], ['噬嗑','Morder y cortar'], ['賁','La gracia'], ['剝','La desintegración'], ['復','El retorno'],
  ['無妄','La inocencia'], ['大畜','La gran acumulación'], ['頤','La nutrición'], ['大過','El gran exceso'], ['坎','Lo abismal'], ['離','Lo luminoso'], ['咸','La influencia'], ['恆','La duración'],
  ['遯','La retirada'], ['大壯','El gran vigor'], ['晉','El progreso'], ['明夷','La luz herida'], ['家人','La familia'], ['睽','La oposición'], ['蹇','El obstáculo'], ['解','La liberación'],
  ['損','La disminución'], ['益','El aumento'], ['夬','La resolución'], ['姤','El encuentro'], ['萃','La reunión'], ['升','El ascenso'], ['困','El agotamiento'], ['井','El pozo'],
  ['革','La renovación'], ['鼎','El caldero'], ['震','El trueno'], ['艮','La quietud'], ['漸','El avance gradual'], ['歸妹','La joven que se casa'], ['豐','La abundancia'], ['旅','El viajero'],
  ['巽','Lo penetrante'], ['兌','La alegría'], ['渙','La dispersión'], ['節','La limitación'], ['中孚','La sinceridad interior'], ['小過','El pequeño exceso'], ['既濟','Después de la culminación'], ['未濟','Antes de la culminación'],
] as const;

export const hexagrams = matrix.flatMap((row, lower) => row.map((number, upper) => ({
  number, chinese: names[number - 1][0], name: names[number - 1][1], symbol: String.fromCodePoint(0x4dbf + number),
  lower: BAGUA_XIAN_TIAN[lower], upper: BAGUA_XIAN_TIAN[upper],
  pattern: TRIGRAM_BITS[BAGUA_XIAN_TIAN[lower].name] + TRIGRAM_BITS[BAGUA_XIAN_TIAN[upper].name],
}))).sort((a, b) => a.number - b.number);

export function hexagramFor(lines: number[]) {
  const found = hexagrams.find(item => item.pattern === lines.join(''));
  if (!found) throw new Error('El hexagrama requiere seis valores binarios.');
  return found;
}
