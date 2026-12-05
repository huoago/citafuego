import { divinationCalendar } from './liu-yao.ts';
import { hexagramFor, resolveLines, type Line } from './iching.ts';
import { WU_XING_KE, WU_XING_SHENG } from './wuxing.ts';

// The Earlier Heaven sequence is read from the bottom line of each trigram.
const earlier = ['111','110','101','100','011','010','001','000'];
const branches = '子丑寅卯辰巳午未申酉戌亥';
const take = (n: number, divisor: number) => n % divisor || divisor;

function cast(upperSum: number, lowerSum: number, lineSum: number) {
  const upper = take(upperSum, 8);
  const lower = take(lowerSum, 8);
  const moving = take(lineSum, 6);
  const lines = Array.from(earlier[lower - 1] + earlier[upper - 1], Number);
  const toss = resolveLines(lines.map((bit, i): Line => i + 1 === moving ? (bit ? 9 : 6) : (bit ? 7 : 8)));
  const main = hexagramFor(toss.base);
  const changed = hexagramFor(toss.changed);
  const nuclear = hexagramFor([...toss.base.slice(1, 4), ...toss.base.slice(2, 5)]);
  const body = moving <= 3 ? main.upper : main.lower;
  const use = moving <= 3 ? main.lower : main.upper;
  const match = (cycle: readonly [string, string][], a: string, b: string) => cycle.some(([x,y]) => x === a && y === b);
  const b = body.element;
  const u = use.element;
  const relationship = b === u ? 'same' : match(WU_XING_SHENG,b,u) ? 'bodyGenerates' : match(WU_XING_SHENG,u,b) ? 'useGenerates' : match(WU_XING_KE,b,u) ? 'bodyControls' : 'useControls';
  return { main, nuclear, changed, moving, upper, lower, upperSum, lowerSum, lineSum, body, use, relationship } as const;
}

export function meiHuaByNumbers(first: number, second: number) {
  if (![first,second].every(n => Number.isInteger(n) && n >= 1 && n <= 999999)) throw new Error('Ingresa dos números enteros entre 1 y 999999.');
  return cast(first, second, first + second);
}

export function meiHuaByLunarParts(yearBranch: number, month: number, day: number, hourBranch: number) {
  if (![yearBranch,month,day,hourBranch].every(Number.isInteger) || yearBranch < 1 || yearBranch > 12 || month < 1 || month > 12 || day < 1 || day > 30 || hourBranch < 1 || hourBranch > 12) {
    throw new Error('Los números lunares o de rama están fuera del intervalo.');
  }
  const total = yearBranch + month + day;
  return cast(total, total + hourBranch, total + hourBranch);
}

export function meiHuaByDate(date: string, time: string) {
  const { year, lunar } = divinationCalendar(date, time);
  const yearBranch = branches.indexOf(year[1]) + 1;
  const month = Math.abs(lunar.getMonth());
  const day = lunar.getDay();
  const hourBranch = lunar.getTimeZhiIndex() + 1;
  return { ...meiHuaByLunarParts(yearBranch,month,day,hourBranch), lunar:{year,yearBranch,month,day,hourBranch,leap:lunar.getMonth() < 0} };
}
