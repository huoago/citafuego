import { wholeSignMethod } from './disclosures.ts';
import { buildPaidReport } from './paid-report.ts';
import { calculateBazi } from './bazi.ts';
import { annualBirthReport, coupleReport, fengShuiReport, iChingReport, numerologyReport, workbookReport, zodiacReport, type CulturalReport } from './cultural-reports.ts';
import { resolveLines } from './iching.ts';
import { calculateNatalChart } from './natal-chart.ts';
import type { AstroProduct } from './report-catalog';
import { TAROT_DECK } from './tarot-data.ts';
import { tarotPositions, tarotReport } from './tarot-reading.ts';

const sample = { date: '2000-01-01', time: '07:00', offset: -300 };

export function sampleReport(product: AstroProduct): { report: CulturalReport; wheel?: ReturnType<typeof calculateNatalChart> } {
  switch (product) {
    case 'ASTRO_ZI_WEI_REPORT': return buildPaidReport(product, { date: sample.date, time: sample.time, convention: 'female' });
    case 'ASTRO_PALM_COMPARISON': return buildPaidReport(product,{a:'1,2,1,3,0',b:'2,2,1,1,4'});
    case 'ASTRO_FACE_COMPARISON': return buildPaidReport(product,{a:'140,400,635,885',b:'130,375,620,870'});
    case 'ASTRO_YEAR_REPORT': return { report: annualBirthReport(sample) };
    case 'ASTRO_COUPLE_REPORT': return { report: coupleReport(sample, { date: '1998-07-08', time: '13:00', offset: -300 }) };
    case 'ASTRO_NUMEROLOGY_REPORT': return { report: numerologyReport(sample.date, 'Ana Pérez') };
    case 'ASTRO_CHINESE_ZODIAC': return { report: zodiacReport('2024-02-09') };
    case 'ASTRO_FENG_SHUI_REPORT': return { report: fengShuiReport(90, 'Estudio') };
    case 'ASTRO_SELF_DISCOVERY': return { report: workbookReport(0, '2027-01-01') };
    case 'ASTRO_TAROT_REPORT': return { report: tarotReport(tarotPositions.map((position, i) => ({ position, card: TAROT_DECK[[2, 17, 33][i]], reversed: i === 1, prompt: 'Escribe una observación concreta y una pregunta abierta.' }))) };
    case 'ASTRO_ICHING_BOOK': {
      const report = iChingReport(resolveLines([9, 7, 7, 7, 7, 7]));
      return { report: { ...report, sections: report.sections.slice(0, 4) } };
    }
    case 'ASTRO_BIRTH_CHART': {
      const chart = calculateNatalChart({ ...sample, latitude: -12.0464, longitude: -77.0428 });
      return { wheel: chart, report: { title: 'Carta natal occidental', subtitle: `${sample.date} · Lima`, slug: 'carta-natal', sections: [
        { title: 'Posiciones tropicales', lines: [`Ascendente: ${chart.ascendant.sign} ${chart.ascendant.degrees}`,
          ...chart.positions.map(item => `${item.name} · ${item.sign} ${item.degrees} · casa ${item.house}`)] },
        wholeSignMethod,
      ] } };
    }
    case 'ASTRO_BAZI_REPORT': {
      const chart = calculateBazi(sample);
      return { report: { title: 'Carta BaZi', subtitle: sample.date, slug: 'bazi', sections: [
        { title: 'Cuatro pilares', lines: chart.pillars.map(p => `${p.label}: ${p.spelling} · ${p.animal} · ${p.elements.join(' / ')}`) },
        { title: 'Cinco elementos', lines: chart.distribution.map(item => `${item.name}: ${item.count}`) },
      ] } };
    }
  }
}
