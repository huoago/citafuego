import type { SiteLanguage } from './site-language';

export const creativeToolCopy: Record<SiteLanguage, [string, string, string, string, string]> = {
  es: ['Estudio creativo', 'Estudio Canvas', 'Álbum de recuerdos', 'Música con Suno · en preparación', 'Video con Seedance · en preparación'],
  en: ['Creative studio', 'Canvas Studio', 'Scrapbook', 'Suno music · in progress', 'Seedance video · in progress'],
  pt: ['Estúdio criativo', 'Estúdio Canvas', 'Álbum de lembranças', 'Música com Suno · em preparação', 'Vídeo com Seedance · em preparação'],
  zh: ['创意工作室', 'Canvas 设计工作室', '数字纪念相册', 'Suno的音乐创建中...', 'Seedance 的视频创建中...'],
};

/* Phase A: concrete high-frequency tool shortcuts for the homepage.
   Kept in the copy library so localized strings never live in page components. */
export const quickToolsCopy = [
  {href:'/tools/pdf',icon:'grid',label:{es:'Unir o convertir PDF',en:'Merge or convert PDF',pt:'Unir ou converter PDF',zh:'合并或转换 PDF'}},
  {href:'/tools/imagenes',icon:'star',label:{es:'Convertir imágenes',en:'Convert images',pt:'Converter imagens',zh:'图片格式转换'}},
  {href:'/tools/generador-qr',icon:'numbers',label:{es:'Crear un QR',en:'Create a QR code',pt:'Criar um QR',zh:'生成二维码'}},
  {href:'/astro/carta-natal',icon:'orbit',label:{es:'Calcular mi carta astral',en:'Calculate my birth chart',pt:'Calcular meu mapa astral',zh:'计算本命星盘'}},
  {href:'/gifts/canvas',icon:'gift',label:{es:'Diseñar una tarjeta',en:'Design a card',pt:'Criar um cartão',zh:'设计贺卡'}},
];

export const homeDirectoryCopy = {
  empty: {es:'Aún no hay perfiles públicos para mostrar.',en:'There are no public profiles to show yet.',pt:'Ainda não há perfis públicos para mostrar.',zh:'目前没有可展示的公开资料。'},
  title: {es:'Perfiles personales · 18+',en:'Personal profiles · 18+',pt:'Perfis pessoais · 18+',zh:'个人资料 · 18 岁以上'},
  explore: {es:'Explorar perfiles',en:'Explore profiles',pt:'Explorar perfis',zh:'查看真实用户'},
};

export const compactHomeCopy = {
  heroTitle: {es:'Herramientas gratis, astrología y regalos digitales.',en:'Free tools, astrology and digital gifts.',pt:'Ferramentas grátis, astrologia e presentes digitais.',zh:'免费工具、星座民俗与数字礼物。'},
  description: {es:'Convierte imágenes y PDF, consulta tu carta astral o crea una sorpresa. Gratis, sin cuenta y sin subir tus archivos.',en:'Convert images and PDFs, read your birth chart or create a surprise. Free, no account, no uploads.',pt:'Converta imagens e PDF, consulte seu mapa astral ou crie uma surpresa. Grátis, sem conta e sem enviar arquivos.',zh:'转换图片与 PDF、查看星盘、制作惊喜礼物。全部免费、无需注册、文件不上传。'},
  explore: {es:'Abrir herramientas',en:'Open tools',pt:'Abrir ferramentas',zh:'打开工具'},
  studio: {es:'Ver recorrido 3D',en:'View the 3D tour',pt:'Ver percurso em 3D',zh:'体验 3D 导览'},
  tools: {es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'},
  astro: {es:'Astrología y tradiciones',en:'Astrology and traditions',pt:'Astrologia e tradições',zh:'星座与民俗'},
  products: {es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字产品'},
  gifts: {es:'Regalos digitales',en:'Digital gifts',pt:'Presentes digitais',zh:'数字礼物'},
  ai: {es:'IA gratis',en:'Free AI',pt:'IA grátis',zh:'免费 AI'},
  fitness: {es:'Fitness y running',en:'Fitness and running',pt:'Fitness e corrida',zh:'健身与跑步'},
  github: {es:'Proyectos GitHub',en:'GitHub projects',pt:'Projetos GitHub',zh:'GitHub 项目'},
};
