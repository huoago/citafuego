'use client';

import { useState } from 'react';
import { useSiteLanguage } from '@/components/site-language';
import { chartZodiac } from '@/lib/astro/natal-chart';
import { annualReport } from '@/lib/astro/cultural-reports';
import { CulturalReportTool, ReportContent } from './cultural-report-tool';

const signLabel = { es: 'Elige tu signo', en: 'Choose your sign', pt: 'Escolha seu signo', zh: '选择你的星座' };
const choose = { es: 'Selecciona', en: 'Select', pt: 'Selecione', zh: '请选择' };
const birthLabel = { es: 'Calcular con mis datos de nacimiento', en: 'Calculate with my birth information', pt: 'Calcular com meus dados de nascimento', zh: '按出生日期和时间计算' };
const chineseSigns = ['白羊座','金牛座','双子座','巨蟹座','狮子座','处女座','天秤座','天蝎座','射手座','摩羯座','水瓶座','双鱼座'];
const englishSigns = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const portugueseSigns = ['Áries','Touro','Gêmeos','Câncer','Leão','Virgem','Libra','Escorpião','Sagitário','Capricórnio','Aquário','Peixes'];

export function Horoscope2027() {
  const locale = useSiteLanguage();
  const [sign, setSign] = useState('');
  const report = sign === '' ? null : annualReport(Number(sign));
  return <>
    <div className="astroForm">
      <label className="astroField">{signLabel[locale]}<select value={sign} onChange={event => setSign(event.target.value)}>
        <option value="">{choose[locale]}</option>
        {chartZodiac.map(({name, glyph}, index) => <option key={name} value={index}>{glyph} {locale === 'zh' ? chineseSigns[index] : locale === 'en' ? englishSigns[index] : locale === 'pt' ? portugueseSigns[index] : name}</option>)}
      </select></label>
    </div>
    {report && <section className="astroResult" aria-labelledby="annual-result"><h2 id="annual-result">{report.title} · {report.subtitle}</h2><ReportContent report={report}/></section>}
    <details className="astroResult"><summary>{birthLabel[locale]}</summary><CulturalReportTool product="ASTRO_YEAR_REPORT"/></details>
  </>;
}
