import { chineseTools } from './astro/chinese-tool-directory';

export const browse = {
  es: 'Ver productos digitales', en: 'Browse digital products', pt: 'Ver produtos digitais', zh: '浏览数字产品',
};
export const astroLinks = [
  { href: '/astro/horoscopo-hoy', icon: 'sun', name: { es: 'Horóscopo diario', en: 'Daily horoscope', pt: 'Horóscopo diário', zh: '每日运势' } },
  { href: '/astro/carta-natal', icon: 'constellation', name: { es: 'Carta natal', en: 'Birth chart', pt: 'Mapa astral', zh: '本命星盘' } },
  { href: '/astro/horoscopo-2027', icon: 'star', name: { es: 'Horóscopo 2027', en: '2027 horoscope', pt: 'Horóscopo 2027', zh: '2027 年运势' } },
  { href: '/astro/iching', icon: 'hexagram', name: { es: 'I Ching y oráculos', en: 'I Ching and oracles', pt: 'I Ching e oráculos', zh: '易经与占卜' } },
  ...[chineseTools.liuYao, chineseTools.meiHua].map(tool => ({ href: tool.path, icon: tool.icon, name: tool.title })),
  { href: '/astro/quiromancia-china', icon: 'palm', name: { es: 'Quiromancia china', en: 'Chinese palmistry', pt: 'Quiromancia chinesa', zh: '中国手相' } },
  { href: '/astro/fisonomia-china', icon: 'portrait', name: { es: 'Fisonomía china', en: 'Chinese face reading', pt: 'Fisionomia chinesa', zh: '中国面相' } },
] as const;

export const homePrioritiesCopy = {
  titleStart: { es: 'Productos digitales', en: 'Digital products', pt: 'Produtos digitais', zh: '数字产品' },
  titleEnd: { es: 'y astrología', en: 'and astrology', pt: 'e astrologia', zh: '与星座民俗' },
  description: {
    es: 'Encuentra agendas, calendarios e informes descargables. Consulta tu signo y explora el I Ching, la quiromancia y otras tradiciones.',
    en: 'Find downloadable planners, calendars and reports. Explore your zodiac sign, the I Ching, palmistry and other traditions.',
    pt: 'Encontre agendas, calendários e relatórios para baixar. Explore seu signo, o I Ching, a quiromancia e outras tradições.',
    zh: '下载数字日程本、日历和报告。查看星座运势，了解易经、手相和其他民俗传统。',
  },
  headlineLink: { es: 'Horóscopo de hoy', en: 'Today’s horoscope', pt: 'Horóscopo de hoje', zh: '查看今日运势' },
  productsDescription: { es: 'Agendas, calendarios e informes en PDF.', en: 'Planners, calendars and PDF reports.', pt: 'Agendas, calendários e relatórios em PDF.', zh: '电子手账、定制日历与 PDF 报告。' },
  astroDescription: { es: 'Horóscopos, cartas natales y tradiciones orientales.', en: 'Horoscopes, birth charts and Eastern traditions.', pt: 'Horóscopos, mapas natais e tradições orientais.', zh: '星座运势、本命星盘与东方传统。' },
  tools: { es: 'Herramientas gratis', en: 'Free tools', pt: 'Ferramentas grátis', zh: '免费工具' },
  toolsDescription: { es: 'Convierte imágenes, PDF y texto en tu dispositivo.', en: 'Convert images, PDFs and text on your device.', pt: 'Converta imagens, PDF e texto no seu dispositivo.', zh: '在本机转换图片、PDF 与文本。' },
  featured: { es: 'Selección digital', en: 'Digital collection', pt: 'Seleção digital', zh: '精选数字产品' },
  plannerDescription: { es: 'Organiza el mes y reutiliza el planificador semanal.', en: 'Plan your month and reuse the weekly planner.', pt: 'Organize o mês e reutilize o planejamento semanal.', zh: '用月历规划日程，重复使用每周计划页。' },
  allAstro: { es: 'Ver astrología', en: 'Explore astrology', pt: 'Explorar astrologia', zh: '查看全部星座民俗' },
  products: { es: 'Productos digitales', en: 'Digital products', pt: 'Produtos digitais', zh: '数字产品' },
  planner: { es: 'Agenda digital', en: 'Digital planner', pt: 'Agenda digital', zh: '数字日程本' },
  calendar: { es: 'Calendario personalizado', en: 'Custom calendar', pt: 'Calendário personalizado', zh: '定制日历' },
  reports: { es: 'Informes astrológicos', en: 'Astrology reports', pt: 'Relatórios astrológicos', zh: '星座与民俗报告' },
  astrology: { es: 'Astrología y tradiciones', en: 'Astrology and traditions', pt: 'Astrologia e tradições', zh: '星座与民俗' },
} as const;
