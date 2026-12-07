import { birthTimes, offsetLabel, type BirthInput } from './birth-input.ts';
import { calculateBazi, compareBazi } from './bazi.ts';
import { annualBirthReport, annualReport, coupleReport, fengShuiReport, iChingReport, numerologyReport,
  workbookReport, zodiacReport, type CulturalReport } from './cultural-reports.ts';
import { calculateNatalChart } from './natal-chart.ts';
import { calculateZiWei } from './zi-wei.ts';
import { resolveLines, type Line } from './iching.ts';
import { drawLoveTarot, tarotReport } from './tarot-reading.ts';
import type { AstroProduct } from './report-catalog.ts';
import { reportCities, type ReportFields } from './report-input.ts';
import { TAROT_DECK } from './tarot-data.ts';
import { buildPhotoReport } from './photo-comparison.ts';
import { drawFromCards } from './tarot-reading.ts';

export type PaidReport = { report: CulturalReport; wheel?: ReturnType<typeof calculateNatalChart> };

function number(value?: string) {
  return value?.trim() ? Number(value) : Number.NaN;
}

function birth(fields: ReportFields, prefix: string, timeRequired = false): BirthInput {
  const input = {date: fields[prefix+'-date'] ?? '', time: fields[prefix+'-time'] || undefined,
    offset: number(fields[prefix+'-offset'])};
  if (timeRequired && !input.time) throw new Error('Ingresa la hora de nacimiento.');
  birthTimes(input);
  return input;
}

export function buildPaidReport(product: AstroProduct, fields: ReportFields): PaidReport {
  const date = fields.date ?? '';
  switch (product) {
    case 'ASTRO_PALM_COMPARISON': return {report:buildPhotoReport('palm',fields)};
    case 'ASTRO_FACE_COMPARISON': return {report:buildPhotoReport('face',fields)};
    case 'ASTRO_YEAR_REPORT': return {report: fields.sign !== undefined
      ? annualReport(number(fields.sign)) : annualBirthReport(birth(fields, 'first'))};
    case 'ASTRO_COUPLE_REPORT': return {report: coupleReport(birth(fields,'first',true),birth(fields,'second',true))};
    case 'ASTRO_NUMEROLOGY_REPORT': return {report: numerologyReport(date,fields.name ?? '')};
    case 'ASTRO_CHINESE_ZODIAC': return {report: zodiacReport(date)};
    case 'ASTRO_FENG_SHUI_REPORT': return {report: fengShuiReport(number(fields.bearing),fields.room ?? '')};
    case 'ASTRO_SELF_DISCOVERY': return {report: workbookReport(number(fields.goal),date)};
    case 'ASTRO_ICHING_BOOK': {
      const values = (fields.lines ?? '').split(',').map(Number);
      if (values.length !== 6 || !values.every(line => [6,7,8,9].includes(line))) throw new Error('Ingresa seis líneas entre 6 y 9.');
      return {report: iChingReport(resolveLines(values as Line[]))};
    }
    case 'ASTRO_TAROT_REPORT': {
      const keys = (fields.cards ?? '').split(',');
      const orientations = (fields.directions ?? '').split(',');
      if (keys.length !== 3 || new Set(keys).size !== 3 || keys.some(key => !TAROT_DECK.some(card => String(card.id) === key))
          || orientations.length !== 3 || orientations.some(value => value !== '0' && value !== '1')) {
        throw new Error('Elige una tirada válida.');
      }
      return {report: tarotReport(drawFromCards(keys.map((key,i) => ({
        card: TAROT_DECK.find(card => String(card.id) === key)!, reversed: orientations[i] === '1',
      }))))};
    }
    case 'ASTRO_BAZI_REPORT': {
      const input = birth(fields,'first');
      const chart = calculateBazi(input);
      const describe = (value: typeof chart) => value.pillars.map(pillar =>
        `${pillar.label}: ${pillar.spelling} · ${pillar.animal} · ${pillar.elements.join(' / ')} · ${pillar.polarity}`);
      const sections = [
        {title:'Maestro del día',lines:[`${chart.dayMaster} · ${chart.dayPolarity}`]},
        {title:'Pilares de nacimiento',lines:describe(chart)},
        {title:'Cinco elementos visibles',lines:chart.distribution.map(({name,count})=>`${name}: ${count}`)},
        ...chart.themes.map(({title,description})=>({title,lines:[description]})),
        {title:'Método',lines:['El año y mes siguen los términos solares. El día cambia a medianoche.', ...(!input.time ? ['Sin hora: tres pilares y mediodía civil para los términos solares.'] : [])]},
      ];
      if (fields['second-date']) {
        const second = calculateBazi(birth(fields,'second'));
        sections.splice(2,0,{title:'Segunda carta y afinidad',lines:[...describe(second),compareBazi(chart,second)]});
      }
      return {report:{ title:'Carta BaZi', subtitle:`${input.date} · ${input.time || 'Hora desconocida'} · ${offsetLabel(input.offset)}`, sections,slug:'bazi' }};
    }
    case 'ASTRO_BIRTH_CHART': {
      const input = birth(fields,'natal',true);
      const city = reportCities[number(fields.location)];
      const latitude = city?.latitude ?? number(fields.latitude);
      const longitude = city?.longitude ?? number(fields.longitude);
      const chart = calculateNatalChart({...input,latitude,longitude});
      return {wheel:chart,report:{title:'Carta natal occidental',subtitle:`${input.date} · ${input.time} · ${offsetLabel(input.offset)} · ${city?.name ?? `${latitude}°, ${longitude}°`}`,slug:'carta-natal',sections:[
        {title:'Tu ascendente',lines:[`Ascendente ${chart.ascendant.sign} · ${chart.ascendant.degrees}`]},
        {title:'Posiciones en el zodíaco tropical',lines:chart.positions.map(item=>`${item.name}: ${item.sign} ${item.degrees} · Casa ${item.house}`)},
        ...chart.themes.map(({title,description})=>({title,lines:[description]})),
        {title:'Aspectos principales',lines:chart.aspects.length ? chart.aspects.map(item=>`${item.first} / ${item.second}: ${item.name} (orbe ${item.orb.toFixed(1)}°)`) : ['Sin aspectos principales.']},
        {title:'Método',lines:['Posiciones geocéntricas con Astronomy Engine. Casas de signos enteros.']},
      ]}};
    }
    case 'ASTRO_ZI_WEI_REPORT': {
      if (fields.convention !== 'male' && fields.convention !== 'female') throw new Error('Selecciona un parámetro tradicional.');
      const chart = calculateZiWei(date,fields.time ?? '',fields.convention);
      return {report:{title:'Carta Zi Wei Dou Shu',subtitle:`${chart.date} · Fecha lunar ${chart.lunarDate}`,slug:'zi-wei',sections:[
        {title:'Indicadores tradicionales',lines:[`Estrella rectora natal: ${chart.soul}`, `Estrella rectora corporal: ${chart.body}`]},
        {title:'Doce palacios y estrellas mayores',lines:chart.palaces.map(p=>`${p.name} (${p.stem} ${p.branch}): ${p.stars.join(', ') || 'sin estrella mayor'}`)},
        {title:'Ciclos tradicionales de diez años',lines:[...chart.palaces].sort((a,b)=>a.ageRange[0]-b.ageRange[0]).map(p=>`${p.ageRange.join('–')} · ${p.name}${p.transformations.length ? ` · ${p.transformations.join(', ')}` : ''}`)},
        {title:'Preguntas para reflexionar',lines:['¿Qué rasgo tuyo aparece en contextos distintos?', '¿Qué hábito quieres cultivar en tus vínculos?', '¿Qué tipo de tarea te deja con más energía?']},
      ]}};
    }
  }
}

export function previewPaidReport({report}: PaidReport) {
  return {...report, sections: report.sections.slice(0,1).map(section=>({...section,lines:section.lines.slice(0,1)}))};
}

export function newTarotFields(): ReportFields {
  const draw = drawLoveTarot();
  return {cards:draw.map(item=>item.card.id).join(','),directions:draw.map(item=>item.reversed ? 1 : 0).join(',')};
}
