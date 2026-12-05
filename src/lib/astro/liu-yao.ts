import { lunarAt } from './bazi.ts';
import { birthTimes } from './birth-input.ts';
import { hexagramFor, resolveLines, type Line } from './iching.ts';
import { WU_XING_ES } from './wuxing.ts';

const stems = '甲乙丙丁戊己庚辛壬癸';
const branches = '子丑寅卯辰巳午未申酉戌亥';
const elementNames = ['木','火','土','金','水'];
const branchElements = [4,2,0,0,2,1,1,2,3,3,2,4];
const spirits = ['青龍','朱雀','勾陳','螣蛇','白虎','玄武'];
const spiritStarts = [0,0,1,1,2,3,4,4,5,5];
const relations = ['兄弟','子孫','妻財','官鬼','父母'];

// Jing Fang arrangement, ordered from the first (bottom) line upward.
const naJia: Record<string, [string, string]> = {
  Qian: ['甲子寅辰','壬午申戌'], Dui: ['丁巳卯丑','丁亥酉未'], Li: ['己卯丑亥','己酉未巳'], Zhen: ['庚子寅辰','庚午申戌'],
  Xun: ['辛丑亥酉','辛未巳卯'], Kan: ['戊寅辰午','戊申戌子'], Gen: ['丙辰午申','丙戌子寅'], Kun: ['乙未巳卯','癸丑亥酉'],
};
const palaceStages = ['八純','一世','二世','三世','四世','五世','遊魂','歸魂'];
const masks = ['000000','100000','110000','111000','111100','111110','111010','000010'];
const seats = [6,1,2,3,4,5,4,3];

const trigramBits = {Qian:'111',Dui:'110',Li:'101',Zhen:'100',Xun:'011',Kan:'010',Gen:'001',Kun:'000'} as const;
type Hexagram = ReturnType<typeof hexagramFor>;
type Palace = { native: Hexagram; stage: string; host: number; response: number };

const palaces = new Map<number, Palace>();
for (const bits of Object.values(trigramBits)) {
  const pure = Array.from(bits.repeat(2), Number);
  const native = hexagramFor(pure);
  masks.forEach((mask, i) => {
    const number = hexagramFor(pure.map((line, j) => line ^ Number(mask[j]))).number;
    const host = seats[i];
    palaces.set(number, { native, stage:palaceStages[i], host, response:(host + 2) % 6 + 1 });
  });
}

function lineRelations(hexagram: Hexagram, element: number) {
  const placements = [naJia[hexagram.lower.name][0], naJia[hexagram.upper.name][1]];
  return placements.flatMap(([stem, ...positions]) => positions.map(branch => {
    const lineElement = branchElements[branches.indexOf(branch)];
    return { stem, branch, element:elementNames[lineElement], relation:relations[(lineElement - element + 5) % 5] };
  }));
}

export function divinationCalendar(date: string, time: string) {
  if (!time) throw new Error('Indica la hora del calendario chino.');
  const { civil } = birthTimes({date,time,offset:480});
  const lunar = lunarAt(civil);
  return { lunar, year:lunar.getYearInGanZhi(), solarYear:lunar.getYearInGanZhiExact(), month:lunar.getMonthInGanZhiExact(), day:lunar.getDayInGanZhi(), empty:lunar.getDayXunKong() };
}

export function arrangeLiuYao(input: Line[], date: string, time: string) {
  const toss = resolveLines(input);
  const { solarYear:year, month, day, empty } = divinationCalendar(date, time);
  const main = hexagramFor(toss.base);
  const changed = hexagramFor(toss.changed);
  const palace = palaces.get(main.number)!;
  const element = WU_XING_ES.indexOf(palace.native.lower.element as typeof WU_XING_ES[number]);
  const root = lineRelations(main, element);
  const changedLines = lineRelations(changed, element);
  const absent = new Set(relations.filter(relation => !root.some(line => line.relation === relation)));
  const hidden = absent.size ? lineRelations(palace.native, element) : [];
  const starts = spiritStarts[stems.indexOf(day[0])];
  const opposite = (branch: string) => branches[(branches.indexOf(branch) + 6) % 12];
  return { main, changed, year, month, day, empty, palace, palaceElement:elementNames[element],
    rows:root.map((line, i) => ({
      ...line, position:i + 1, value:input[i], yinYang:toss.base[i], changedYinYang:toss.changed[i],
      spirit:spirits[(starts + i) % 6], seat:palace.host === i + 1 ? '世' : palace.response === i + 1 ? '應' : '',
      changed:input[i] === 6 || input[i] === 9 ? changedLines[i] : null,
      hidden:hidden[i] && absent.has(hidden[i].relation) ? hidden[i] : null,
      empty:empty.includes(line.branch), monthBreak:line.branch === opposite(month[1]), dayOpposition:line.branch === opposite(day[1]),
    })),
  };
}
