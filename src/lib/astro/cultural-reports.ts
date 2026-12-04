import { birthTimes, type BirthInput } from './birth-input.ts';
import { chineseZodiacDetails } from './bazi.ts';
import { chartZodiac, planetPositions, synastry, zodiacTheme } from './natal-chart.ts';
import { skyCalendar, solarReturn, timeUTC } from './sky-calendar.ts';
import { BAGUA_HOU_TIAN } from './wuxing.ts';
import { hexagramFor, hexagrams, tossSixLines, type Toss } from './iching.ts';

export type ReportSection = { title: string; lines: string[] };
export type CulturalReport = { title: string; subtitle: string; sections: ReportSection[]; slug: string };

const section = (title: string, ...lines: string[]): ReportSection => ({ title, lines });
const degree = (text: string) => text.replace('′', "'");
const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const monthPlans = [
  'Define un objetivo y una forma sencilla de observar el progreso.', 'Habla con alguien que pueda darte otra perspectiva.',
  'Revisa qué compromisos quieres mantener durante el próximo trimestre.', 'Prueba una rutina pequeña y anota cómo cambia tu energía.',
  'Reserva tiempo para una conversación que has postergado.', 'Haz balance y reduce lo que compite con tus prioridades.',
  'Identifica una actividad que te haga sentir presente.', 'Pide comentarios sobre una idea antes de darla por terminada.',
  'Vuelve a tu objetivo y cambia un paso si el contexto cambió.', 'Elige algo que puedas compartir o enseñar.',
  'Reconoce qué funcionó y documenta cómo lo conseguiste.', 'Cierra un pendiente y escribe una nota para tu yo del próximo año.',
];

export function annualReport(signIndex: number, birth?: BirthInput): CulturalReport {
  const sign = chartZodiac[signIndex];
  if (!sign) throw new Error('Selecciona un signo.');
  const events = skyCalendar(2027);
  const returnDate = birth ? solarReturn(2027, birthTimes(birth).instant) : null;
  const sections = [section('Lectura anual por signo', `Tema para ${sign.name}: ${zodiacTheme(signIndex)}.`,
    'Elige una meta y una forma de comprobar avances cada trimestre. Los temas son ejercicios de reflexión cultural.')];
  if (birth) sections.push(section('Retorno solar personalizado',
    returnDate ? `El Sol vuelve a tu longitud eclíptica natal el ${timeUTC(returnDate)}.` : 'No se encontró un retorno solar dentro de este año UTC con la convención aplicada.',
    birth.time ? 'Cálculo basado en la fecha, hora y desfase UTC que ingresaste.' : 'Hora de nacimiento desconocida: se usa el mediodía civil como aproximación.'));
  for (const [index, month] of months.entries()) {
    const newMoons = events.filter(event => event.title === 'Luna nueva' && event.date.getUTCMonth() === index);
    sections.push(section(month, monthPlans[(index + signIndex) % 12], ...newMoons.map(event => `Luna nueva: ${timeUTC(event.date)}.`)));
  }
  sections.push(section('Método', 'Longitud solar aparente geocéntrica y fases lunares calculadas con Astronomy Engine. Las horas astronómicas se muestran en UTC.'));
  return { title: 'Informe astrológico 2027', subtitle: sign.name, sections, slug: 'informe-2027' };
}

export function annualBirthReport(birth: BirthInput) {
  const sun = planetPositions(birthTimes(birth).instant)[0];
  const report = annualReport(sun.signIndex, birth);
  if (!birth.time) report.sections.push(section('Límite de signo', 'Si naciste cerca de un cambio de signo, añade tu hora real y el desfase UTC para confirmarlo.'));
  return report;
}

const aspectPrompts: Record<string, string> = {
  Conjunción: '¿Cuándo sienten que tienen el mismo enfoque? ¿Cuándo necesitan espacio?',
  Sextil: '¿Qué hábito de apoyo les gustaría practicar de forma más constante?',
  Cuadratura: 'Elijan una diferencia concreta y acuerden cómo hablar de ella sin atribuir intenciones.',
  Trígono: 'Identifiquen una actividad que fluye y expliquen qué aporta cada persona.',
  Oposición: 'Distingan las necesidades que se complementan de las que requieren un acuerdo explícito.',
};

export function coupleReport(a: BirthInput, b: BirthInput): CulturalReport {
  const data = synastry(a, b);
  return { title: 'Informe de sinastría', subtitle: `${a.date} / ${b.date}`, slug: 'sinastria', sections: [
    section('Posiciones de ambas cartas', ...data.personA.map((first, i) => {
      const second = data.personB[i];
      return `${first.name} · A: ${first.sign} ${degree(first.degrees)} · B: ${second.sign} ${degree(second.degrees)}`;
    })),
    section('Aspectos entre cartas', ...(data.aspects.length ? data.aspects.map(item => `A ${item.first} / B ${item.second}: ${item.name} · orbe ${item.orb.toFixed(2)}°`) : ['Sin aspectos en el rango analizado.'])),
    section('Guía de conversación', ...[...new Set(data.aspects.slice(0, 5).map(item => item.name))].map(name => `${name}. ${aspectPrompts[name]}`), 'Escriban un acuerdo concreto y acuerden cuándo volver a conversar.'),
    section('Método', 'Posiciones geocéntricas tropicales. Cinco aspectos principales, con orbes de hasta 5°. La lectura es simbólica; no se asigna un porcentaje a la relación.'),
  ] };
}

function reduce(value: number) {
  const trace = [value];
  while (value > 9 && ![11, 22, 33].includes(value)) {
    value = Array.from(String(value), Number).reduce((sum, d) => sum + d, 0);
    trace.push(value);
  }
  return trace.join(' → ');
}

const lettersValue = (letters: string) => Array.from(letters).reduce((sum, letter) => sum + ((letter.charCodeAt(0) - 65) % 9) + 1, 0);
const digitsValue = (digits: string) => Array.from(digits.replace(/\D/g, ''), Number).reduce((sum, digit) => sum + digit, 0);

export function numerologyReport(date: string, name: string): CulturalReport {
  birthTimes({ date, offset: 0 });
  const cleaned = name.normalize('NFKD').toUpperCase().replace(/[^A-Z]/g, '');
  if (name.trim() && !cleaned) throw new Error('Escribe el nombre en alfabeto latino o usa una transliteración.');
  const vowels = cleaned.replace(/[^AEIOU]/g, '');
  const consonants = cleaned.replace(/[AEIOU]/g, '');
  const rows = [ `Camino de vida: ${reduce(digitsValue(date))}`, `Año personal 2027: ${reduce(digitsValue(date.slice(5) + '2027'))}` ];
  if (cleaned) rows.push(`Expresión (${cleaned}): ${reduce(lettersValue(cleaned))}`,
    `Vocales (${vowels || 'sin vocales A/E/I/O/U'}): ${vowels ? reduce(lettersValue(vowels)) : 'no calculado'}`,
    `Consonantes (${consonants || 'sin consonantes'}): ${consonants ? reduce(lettersValue(consonants)) : 'no calculado'}`);
  return { title: 'Informe de numerología', subtitle: date, slug: 'numerologia', sections: [section('Tus números y reducciones', ...rows),
    section('Método pitagórico moderno', 'A–I se asignan a 1–9 y la secuencia se repite con J–R y S–Z. Se normalizan los acentos, se trata Y como consonante y se conservan 11, 22 y 33 durante la reducción.',
      'Año personal: suma de los dígitos de mes, día y 2027.'),
    section('Reflexión', 'Toma una palabra que asocies con uno de los resultados. Anota una situación cotidiana y una decisión que puedas observar en una semana.'),
  ] };
}

export function zodiacReport(date: string): CulturalReport {
  const result = chineseZodiacDetails(date);
  return { title: 'Informe de zodíaco chino', subtitle: date, slug: 'zodiaco-chino', sections: [
    section('Tu año lunar', `${result.animal} · ${result.element} ${result.polarity} · tallo ${result.stem}`,
      `Año ${result.year}, mes ${result.month}${result.leap ? ' intercalar' : ''}, día ${result.day}.`,
      `El año lunar comenzó el ${result.newYear}.`),
    section('Cómo se calcula', 'El animal corresponde a una rama terrestre y el elemento y polaridad al tallo celeste. Su combinación recorre un ciclo de 60 años.',
      'El zodíaco civil usa el Año Nuevo Lunar, con calendario de China (UTC+08:00). El cambio de pilar en BaZi usa el término solar Lichun.'),
    section('Para explorar', `El siguiente año del ${result.animal} es ${result.year + 12}, con un tallo diferente. Pregunta cómo se celebra el Año Nuevo Lunar en tu familia o comunidad.`),
  ] };
}

const bearingNames = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
export function fengShuiReport(bearing: number, room: string): CulturalReport {
  if (!Number.isFinite(bearing) || bearing < 0 || bearing > 360) throw new Error('Ingresa un rumbo entre 0° y 360°.');
  if (!room.trim()) throw new Error('Indica el espacio que quieres observar.');
  const index = Math.floor(((bearing % 360 + 22.5) % 360) / 45);
  const sector = BAGUA_HOU_TIAN.find(item => item.direction === bearingNames[index])!;
  return { title: 'Informe cultural de Feng Shui', subtitle: `${room.trim()} · ${bearing % 360}°`, slug: 'feng-shui', sections: [
    section('Sector del Bagua', `${sector.direction} · ${sector.name} (${sector.nature}) · elemento ${sector.element}.`,
      `Sector centrado en ${index * 45}°, con 22,5° a cada lado y límite superior excluido.`),
    section('Mapa de referencia', ...bearingNames.map((name, i) => `${i * 45}° ${name}: ${BAGUA_HOU_TIAN.find(item => item.direction === name)?.name}`)),
    section('Recorrido para observar el espacio', `En ${room.trim()}, anota las entradas, las zonas de luz y dónde cambia el recorrido durante el día.`,
      'Dibuja una planta sencilla con el norte señalado. Coloca el mapa desde el centro del espacio y compara con tus observaciones.',
      'Repite la medición lejos de objetos metálicos y anota si la brújula usa norte magnético o geográfico.'),
    section('Convención', 'Bagua del Cielo Posterior y ocho sectores de brújula. Referencia cultural para observar el espacio, sin diagnóstico ni recomendaciones de obra.'),
  ] };
}

export function hexagramDescription(item: typeof hexagrams[number]) {
  return [ `Trigrama superior: ${item.upper.name}, ${item.upper.nature}. Trigrama inferior: ${item.lower.name}, ${item.lower.nature}.`,
    `Líneas de abajo a arriba: ${Array.from(item.pattern, line => line === '1' ? 'yang' : 'yin').join(', ')}.` ];
}

export function iChingReport(toss: Toss = tossSixLines()): CulturalReport {
  const initial = hexagramFor(toss.base);
  const changed = hexagramFor(toss.changed);
  const moving = toss.lines.flatMap((line, index) => line === 6 || line === 9 ? [index + 1] : []);
  return { title: 'Manual de los 64 hexagramas', subtitle: 'Orden del rey Wen · método de las tres monedas', slug: 'iching', sections: [
    section('Tu tirada', `Principal: ${initial.number}. ${initial.name}.`, `Resultante: ${changed.number}. ${changed.name}.`,
      `Líneas móviles de abajo a arriba: ${moving.length ? moving.join(', ') : 'ninguna'}.`, '6 y 9 son móviles; 7 y 8 permanecen. Consulta ambos registros en el índice.'),
    ...hexagrams.map(item => section(`${item.number}. ${item.name}`, ...hexagramDescription(item))),
  ] };
}

const goals = [
  'Definir prioridades', 'Conservar un hábito', 'Mejorar una conversación', 'Cerrar una etapa',
] as const;
export const workbookGoals = goals;
const exercises = [
  ['Haz un inventario de tus compromisos.', 'Elige una prioridad a la que dedicarás tiempo.', 'Registra dos momentos en que protegiste esa prioridad.', 'Elimina o aplaza un compromiso que ya no encaje.'],
  ['Anota cuándo y dónde ocurre el hábito.', 'Elige una versión mínima y una señal para empezar.', 'Registra los días y qué ayudó o dificultó la práctica.', 'Ajusta la señal, la duración o el lugar con tus notas.'],
  ['Describe una conversación y separa observación de interpretación.', 'Escribe una pregunta abierta y elige un momento apropiado.', 'Resume lo que escuchaste y comprueba si lo entendiste bien.', 'Acordad un siguiente paso y una fecha de revisión.'],
  ['Escribe lo que quieres conservar de esa etapa.', 'Revisa qué pendientes puedes resolver y cuáles puedes dejar.', 'Haz un gesto de cierre que tenga sentido para ti.', 'Describe una acción pequeña para la siguiente etapa.'],
] as const;

export function workbookReport(goalIndex: number, date: string): CulturalReport {
  const goal = goals[goalIndex];
  if (!goal) throw new Error('Selecciona un enfoque.');
  const { civil } = birthTimes({ date, offset: 0 });
  return { title: 'Cuaderno de autoexploración', subtitle: `${goal} · ${date}`, slug: 'autoexploracion', sections: [
    section('Define tu objetivo', 'Describe qué cambio te gustaría observar y qué evidencia te ayudaría a reconocerlo.'),
    ...exercises[goalIndex].map((exercise, i) => section(`Semana ${i + 1} · ${new Date(civil.getTime() + i * 7 * 86_400_000).toISOString().slice(0, 10)}`,
      exercise, 'Escribe una observación, una dificultad y el siguiente ajuste.')),
    section('Cierre', 'Compara la última semana con la primera. Decide qué conservarás y fija una fecha para volver a revisar.'),
  ] };
}
