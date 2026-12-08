import type { SiteLanguage } from './site-language';

export const creativeToolCopy: Record<SiteLanguage, [string, string, string, string, string]> = {
  es: ['Estudio creativo', 'Estudio Canvas · en preparación', 'Álbum · en preparación', 'Música con Suno · en preparación', 'Video con Seedance · en preparación'],
  en: ['Creative studio', 'Canvas Studio · in progress', 'Scrapbook · in progress', 'Suno music · in progress', 'Seedance video · in progress'],
  pt: ['Estúdio criativo', 'Estúdio Canvas · em preparação', 'Álbum · em preparação', 'Música com Suno · em preparação', 'Vídeo com Seedance · em preparação'],
  zh: ['创意工作室', 'Canvas Studio创建中...', '剪贴簿创建中...', 'Suno的音乐创建中...', 'Seedance 的视频创建中...'],
};

export const homeDirectoryCopy = {
  empty: {es:'Aún no hay perfiles públicos para mostrar.',en:'There are no public profiles to show yet.',pt:'Ainda não há perfis públicos para mostrar.',zh:'目前没有可展示的公开资料。'},
  eyebrow: {es:'Perfiles personales en Perú y Lima',en:'Personal profiles in Peru and Lima',pt:'Perfis pessoais no Peru e em Lima',zh:'秘鲁和利马的个人资料'},
  title: {es:'Descubre personas, historias y estilos de vida',en:'Discover people, stories and lifestyles',pt:'Descubra pessoas, histórias e estilos de vida',zh:'探索人物、故事和生活方式'},
  description: {es:'Encuentra perfiles públicos por ciudad, distrito e intereses.',en:'Find public profiles by city, district and interests.',pt:'Encontre perfis públicos por cidade, distrito e interesses.',zh:'按城市、地区和兴趣查找已公开的真实用户资料。'},
  explore: {es:'Explorar perfiles',en:'Explore profiles',pt:'Explorar perfis',zh:'查看真实用户'},
};
