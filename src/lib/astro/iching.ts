// I Ching coin toss (三枚铜钱起卦): real algorithm, 3 coins × 6 throws.
// Line values: 6=老阴(changing yin), 7=少阳(yang), 8=少阴(yin), 9=老阳(changing yang).
// 本卦 (base hexagram) from line values; 变卦 (changed) from flipping moving lines (6,9).
import { BAGUA_XIAN_TIAN } from './wuxing';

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
