import type { SiteLanguage } from './site-language';

export const creativeToolCopy: Record<SiteLanguage, [string, string, string, string, string]> = {
  es: ['Estudio creativo', 'Estudio Canvas', 'Álbum de recuerdos', 'Música con Suno · en preparación', 'Video con Seedance · en preparación'],
  en: ['Creative studio', 'Canvas Studio', 'Scrapbook', 'Suno music · in progress', 'Seedance video · in progress'],
  pt: ['Estúdio criativo', 'Estúdio Canvas', 'Álbum de lembranças', 'Música com Suno · em preparação', 'Vídeo com Seedance · em preparação'],
  zh: ['创意工作室', 'Canvas 设计工作室', '数字纪念相册', 'Suno的音乐创建中...', 'Seedance 的视频创建中...'],
};

export const homeDirectoryCopy = {
  empty: {es:'Aún no hay perfiles públicos para mostrar.',en:'There are no public profiles to show yet.',pt:'Ainda não há perfis públicos para mostrar.',zh:'目前没有可展示的公开资料。'},
  title: {es:'Perfiles personales · 18+',en:'Personal profiles · 18+',pt:'Perfis pessoais · 18+',zh:'个人资料 · 18 岁以上'},
  explore: {es:'Explorar perfiles',en:'Explore profiles',pt:'Explorar perfis',zh:'查看真实用户'},
};

export const compactHomeCopy = {
  description: {es:'Astrología, herramientas gratis y productos digitales para tus ideas.',en:'Astrology, free tools and digital products for your ideas.',pt:'Astrologia, ferramentas grátis e produtos digitais para suas ideias.',zh:'探索星座民俗、免费工具与数字产品。'},
  explore: {es:'Explorar ahora',en:'Explore now',pt:'Explorar agora',zh:'立即探索'},
  studio: {es:'Ver recorrido 3D',en:'View the 3D tour',pt:'Ver percurso em 3D',zh:'体验 3D 导览'},
  tools: {es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'},
  astro: {es:'Astrología y tradiciones',en:'Astrology and traditions',pt:'Astrologia e tradições',zh:'星座与民俗'},
  products: {es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字产品'},
  gifts: {es:'Regalos digitales',en:'Digital gifts',pt:'Presentes digitais',zh:'数字礼物'},
  ai: {es:'IA gratis',en:'Free AI',pt:'IA grátis',zh:'免费 AI'},
  fitness: {es:'Fitness y running',en:'Fitness and running',pt:'Fitness e corrida',zh:'健身与跑步'},
  github: {es:'Proyectos GitHub',en:'GitHub projects',pt:'Projetos GitHub',zh:'GitHub 项目'},
};
