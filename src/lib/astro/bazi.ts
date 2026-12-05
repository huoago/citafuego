import { Lunar, Solar } from 'lunar-typescript';
import { birthTimes, type BirthInput } from './birth-input.ts';

const elements = ['Madera', 'Fuego', 'Tierra', 'Metal', 'Agua'] as const;
type Element = typeof elements[number];
const elementNames: Record<string, Element> = { 木: 'Madera', 火: 'Fuego', 土: 'Tierra', 金: 'Metal', 水: 'Agua' };
const stems = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
const branches = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
const animals = ['Rata', 'Buey', 'Tigre', 'Conejo', 'Dragón', 'Serpiente', 'Caballo', 'Cabra', 'Mono', 'Gallo', 'Perro', 'Cerdo'];

const focus: Record<Element, [personal: string, relationships: string, projects: string]> = {
  Madera: ['crecimiento y flexibilidad', 'dar espacio a ritmos distintos', 'ensayar un cambio pequeño antes de ampliarlo'],
  Fuego: ['expresión y entusiasmo', 'mostrar afecto y escuchar la respuesta', 'compartir temprano una idea para recibir comentarios'],
  Tierra: ['estabilidad y cuidado', 'hacer explícitos los acuerdos cotidianos', 'crear una rutina simple y revisarla en una semana'],
  Metal: ['criterio y límites', 'hablar de límites con respeto', 'decidir qué simplificar y qué medir'],
  Agua: ['escucha y adaptación', 'dejar tiempo para responder a temas delicados', 'observar antes de elegir una estrategia'],
};

export function lunarAt(date: Date) {
  return Solar.fromYmdHms(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(),
    date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()).getLunar();
}

export function chineseZodiacDetails(date: string) {
  const { civil } = birthTimes({ date, offset: 480 });
  const lunar = lunarAt(civil);
  const ganZhi = lunar.getYearInGanZhi();
  const stemIndex = '甲乙丙丁戊己庚辛壬癸'.indexOf(ganZhi[0]);
  const animal = animals['子丑寅卯辰巳午未申酉戌亥'.indexOf(ganZhi[1])];
  return { animal, ganZhi, stem: stems[stemIndex], element: elements[Math.floor(stemIndex / 2)], polarity: stemIndex % 2 ? 'Yin' : 'Yang',
    year: lunar.getYear(), month: Math.abs(lunar.getMonth()), day: lunar.getDay(), leap: lunar.getMonth() < 0,
    newYear: Lunar.fromYmd(lunar.getYear(), 1, 1).getSolar().toYmd() };
}

function pillar(label: string, symbols: string, wuxing: string, hidden: string[]) {
  const stemIndex = '甲乙丙丁戊己庚辛壬癸'.indexOf(symbols[0]);
  const branchIndex = '子丑寅卯辰巳午未申酉戌亥'.indexOf(symbols[1]);
  return {
    label, symbols, spelling: `${stems[stemIndex]} ${branches[branchIndex]}`, animal: animals[branchIndex],
    elements: Array.from(wuxing, character => elementNames[character]),
    polarity: stemIndex % 2 === 0 ? 'Yang' : 'Yin', hidden,
  };
}

export function calculateBazi(input: BirthInput) {
  const { civil, instant } = birthTimes(input);
  const local = lunarAt(civil).getEightChar();
  local.setSect(2); // The day pillar changes at civil midnight.
  // The library tabulates solar terms in China Standard Time. The instant is
  // converted only for those boundaries. Day and hour use the birth wall time.
  const terms = lunarAt(new Date(instant.getTime() + 8 * 3_600_000)).getEightChar();
  const dayMaster = elementNames[local.getDayWuXing()[0]];
  const pillars = [
    pillar('Año', terms.getYear(), terms.getYearWuXing(), terms.getYearHideGan()),
    pillar('Mes', terms.getMonth(), terms.getMonthWuXing(), terms.getMonthHideGan()),
    pillar('Día', local.getDay(), local.getDayWuXing(), local.getDayHideGan()),
  ];
  if (input.time) {
    // An early Zi hour uses the same stem as its civil day in this convention.
    const hour = civil.getUTCHours() === 23 ? lunarAt(new Date(civil.getTime() - 23 * 3_600_000)).getEightChar() : local;
    pillars.push(pillar('Hora', hour.getTime(), hour.getTimeWuXing(), hour.getTimeHideGan()));
  }
  const distribution = elements.map(name => ({ name, count: pillars.flatMap(item => item.elements).filter(element => element === name).length }));
  const strongest = Math.max(...distribution.map(item => item.count));
  const prominent = distribution.filter(item => item.count === strongest).map(item => item.name);
  const dayPolarity = pillars[2].polarity;
  const themes = [
    { title: 'Autoconocimiento', description: `El maestro del día, ${dayMaster} ${dayPolarity}, simboliza ${focus[dayMaster][0]}. Piensa en una situación reciente en la que te reconociste en esa imagen y otra en la que actuaste de forma distinta.` },
    { title: 'Vínculos', description: `Usa ${dayMaster.toLowerCase()} como punto de partida para ${focus[dayMaster][1]}. Elige una conversación concreta y escribe qué necesitas comunicar y qué te gustaría preguntar.` },
    { title: 'Proyectos', description: `En tu recuento visible destacan ${prominent.join(' y ').toLowerCase()}. Una forma de llevar la lectura a tu agenda es ${focus[prominent[0]][2]}.` },
  ];
  return { pillars, distribution, dayMaster, dayPolarity, themes };
}

export function compareBazi(first: ReturnType<typeof calculateBazi>, second: ReturnType<typeof calculateBazi>) {
  const firstIndex = elements.indexOf(first.dayMaster);
  const secondIndex = elements.indexOf(second.dayMaster);
  const distance = (secondIndex - firstIndex + elements.length) % elements.length;
  if (distance === 0) return 'Sus maestros del día comparten elemento. Identifiquen una costumbre que les da confianza y otra que quieran variar.';
  if (distance === 1 || distance === 4) return 'Sus elementos vecinos pertenecen al ciclo tradicional de generación. Conversen sobre cómo se apoyan y cuándo cada uno necesita autonomía.';
  return 'Sus elementos se relacionan en el ciclo tradicional de regulación. Elijan una diferencia concreta y acuerden cómo tratarla sin dar por supuesta la intención del otro.';
}

const solarTermNames = {
  小寒: 'Frío menor', 大寒: 'Frío mayor', 立春: 'Inicio de la primavera', 雨水: 'Agua de lluvia', 惊蛰: 'Despertar de los insectos', 春分: 'Equinoccio de marzo',
  清明: 'Claridad luminosa', 谷雨: 'Lluvia de los granos', 立夏: 'Inicio del verano', 小满: 'Grano temprano', 芒种: 'Grano con arista', 夏至: 'Solsticio de junio',
  小暑: 'Calor menor', 大暑: 'Calor mayor', 立秋: 'Inicio del otoño', 处暑: 'Fin del calor', 白露: 'Rocío blanco', 秋分: 'Equinoccio de septiembre',
  寒露: 'Rocío frío', 霜降: 'Primera escarcha', 立冬: 'Inicio del invierno', 小雪: 'Nieve menor', 大雪: 'Nieve mayor', 冬至: 'Solsticio de diciembre',
} as const;

export function lunarToGregorian(year: number, month: number, day: number, intercalary: boolean) {
  if (![year, month, day].every(Number.isInteger) || year < 1901 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 30) {
    throw new Error('Ingresa un año de 1901 a 2099, mes de 1 a 12 y día de 1 a 30.');
  }
  try {
    const date = Lunar.fromYmd(year, intercalary ? -month : month, day).getSolar().toYmd();
    birthTimes({date,offset:480});
    return date;
  } catch { throw new Error('Esa fecha lunar no existe o está fuera del intervalo admitido.'); }
}

export function lunarCalendar(date: string) {
  const { civil } = birthTimes({ date, offset: 480 });
  const lunar = lunarAt(civil);
  const year = civil.getUTCFullYear();
  const terms = Solar.fromYmdHms(year, 7, 1, 12, 0, 0).getLunar().getJieQiTable();
  // The table also contains aliases and adjacent-year terms. Select the 24
  // canonical names and use the following winter-solstice entry if necessary.
  const solarTerms = Object.entries(solarTermNames).map(([symbol, name]) => {
    const term = symbol === '冬至' && terms[symbol].getYear() !== year ? terms.DONG_ZHI : terms[symbol];
    return { symbol, name, date: term.toYmd(), time: term.toYmdHms().slice(11) };
  });
  return {
    year: lunar.getYear(), month: Math.abs(lunar.getMonth()), day: lunar.getDay(), leap: lunar.getMonth() < 0,
    symbols: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    animal: animals['子丑寅卯辰巳午未申酉戌亥'.indexOf(lunar.getYearInGanZhi()[1])],
    festivals: lunar.getFestivals(), solarTerms,
  };
}
