import { astro } from 'iztro';
import { birthTimes } from './birth-input.ts';

const palaces: Record<string, [label: string, symbol: string]> = {
  soul: ['Identidad', '命宫'], siblings: ['Hermanos', '兄弟宫'], spouse: ['Pareja', '夫妻宫'], children: ['Hijos', '子女宫'],
  wealth: ['Recursos', '财帛宫'], health: ['Bienestar', '疾厄宫'], surface: ['Movilidad', '迁移宫'], friends: ['Amistades', '交友宫'],
  career: ['Vocación', '官禄宫'], property: ['Hogar', '田宅宫'], spirit: ['Vida interior', '福德宫'], parents: ['Padres', '父母宫'],
};

const stars: Record<string, string> = {
  emperor: 'Zi Wei', advisor: 'Tian Ji', sun: 'Tai Yang', marshal: 'Wu Qu', fortunate: 'Tian Tong', judge: 'Lian Zhen',
  empress: 'Tian Fu', moon: 'Tai Yin', wolf: 'Tan Lang', advocator: 'Ju Men', minister: 'Tian Xiang', sage: 'Tian Liang',
  warrior: 'Qi Sha', rebel: 'Po Jun',
};

export function calculateZiWei(date: string, time: string, convention: 'male' | 'female') {
  if (!time) throw new Error('Ingresa la hora de nacimiento.');
  const { civil } = birthTimes({ date, time, offset: 0 });
  // Zi hours split into 00:00–00:59 and 23:00–23:59 in iztro's 0–12 input.
  const index = Math.floor((civil.getUTCHours() + 1) / 2);
  const chart = astro.bySolar(date, index, convention, true, 'en-US');
  return {
    date,
    lunarDate: chart.lunarDate,
    soul: stars[chart.soul] ?? chart.soul,
    body: stars[chart.body] ?? chart.body,
    palaces: chart.palaces.map(palace => {
      const [name, symbol] = palaces[palace.name] ?? [palace.name, ''];
      return { name, symbol, branch: palace.earthlyBranch, stem: palace.heavenlyStem,
        stars: palace.majorStars.map(star => stars[star.name] ?? star.name),
        transformations: [...palace.majorStars, ...palace.minorStars].filter(star => star.mutagen).map(star => `${stars[star.name] ?? star.name} (${star.mutagen})`),
        ageRange: palace.decadal.range,
        body: palace.isBodyPalace };
    }),
  };
}
