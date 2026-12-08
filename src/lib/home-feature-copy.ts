import { chineseTools } from './astro/chinese-tool-directory';
import type { SiteLanguage } from './site-language';

type FeatureCopy = [tab: string, title: string, description: string, primary: string, secondary: string];

export const creativeToolCopy: Record<SiteLanguage, [string, string, string, string, string]> = {
  es: ['Estudio creativo', 'Estudio Canvas · en preparación', 'Álbum · en preparación', 'Música con Suno · en preparación', 'Video con Seedance · en preparación'],
  en: ['Creative studio', 'Canvas Studio · in progress', 'Scrapbook · in progress', 'Suno music · in progress', 'Seedance video · in progress'],
  pt: ['Estúdio criativo', 'Estúdio Canvas · em preparação', 'Álbum · em preparação', 'Música com Suno · em preparação', 'Vídeo com Seedance · em preparação'],
  zh: ['创意工作室', 'Canvas Studio创建中...', '剪贴簿创建中...', 'Suno的音乐创建中...', 'Seedance 的视频创建中...'],
};

export const homeFeatureCopy: Record<SiteLanguage, {
  label: string; previous: string; next: string;
  gifts: FeatureCopy; astro: FeatureCopy; shop: FeatureCopy; studio: FeatureCopy;
}> = {
  es: {
    label: 'Destacados de CitaFuego', previous: 'Anterior', next: 'Siguiente',
    gifts: ['Regalos', 'Amigo Secreto entre amigos', 'Sortea los nombres en privado o crea un calendario de Navidad con mensajes de tus amigos.', 'Organizar el sorteo', 'Crear un calendario'],
    astro: ['Astrología', 'Horóscopo 2027 y carta natal', 'Lee el tema del año para tu signo. Explora también tu carta natal, BaZi y el calendario lunar.', 'Ver horóscopo 2027', 'Explorar informes'],
    shop: ['Tienda', 'Agendas y calendarios personalizados', 'Organiza el año con una agenda digital o un calendario con tus propias fotos y fechas.', 'Ver agendas', 'Ver calendario con fotos'],
    studio: ['Estudio', 'Tu 2026 en un álbum', 'Reúne fotos y mensajes de este año. Descarga un álbum PDF o crea un póster para compartir.', 'Crear mi álbum', 'Abrir Canvas'],
  },
  en: {
    label: 'CitaFuego highlights', previous: 'Previous', next: 'Next',
    gifts: ['Gifts', 'Secret Santa with friends', 'Draw names privately or make a Christmas countdown with messages from your friends.', 'Organize a draw', 'Create a calendar'],
    astro: ['Astrology', '2027 horoscope and birth chart', 'Read the year’s theme for your sign. Explore your birth chart, BaZi, and the Chinese lunar calendar.', 'See the 2027 horoscope', 'Explore reports'],
    shop: ['Shop', 'Personalized planners and calendars', 'Plan the year with a digital planner or a calendar that features your own photos and dates.', 'See planners', 'See photo calendar'],
    studio: ['Studio', 'Your 2026 in a photo book', 'Collect the photos and notes that made your year. Download a PDF photo book or make a poster to share.', 'Make my photo book', 'Open Canvas'],
  },
  pt: {
    label: 'Destaques do CitaFuego', previous: 'Anterior', next: 'Próximo',
    gifts: ['Presentes', 'Amigo secreto com os amigos', 'Sorteie os nomes em segredo ou crie um calendário de Natal com mensagens dos amigos.', 'Organizar sorteio', 'Criar calendário'],
    astro: ['Astrologia', 'Horóscopo 2027 e mapa natal', 'Leia o tema do ano para seu signo. Explore seu mapa natal, o BaZi e o calendário lunar chinês.', 'Ver horóscopo 2027', 'Explorar relatórios'],
    shop: ['Loja', 'Agendas e calendários personalizados', 'Organize o ano com uma agenda digital ou um calendário com suas fotos e datas.', 'Ver agendas', 'Ver calendário com fotos'],
    studio: ['Estúdio', 'Seu 2026 em um álbum', 'Reúna fotos e mensagens do ano. Baixe um álbum em PDF ou crie um pôster para compartilhar.', 'Criar meu álbum', 'Abrir Canvas'],
  },
  zh: {
    label: 'CitaFuego 精选', previous: '上一项', next: '下一项',
    gifts: ['数字礼物', '和朋友交换一份秘密礼物', '私密抽签分配送礼对象，或制作圣诞倒数日历，邀请朋友写下祝福。', '开始礼物抽签', '制作圣诞日历'],
    astro: ['星座与传统文化', '2027 星座年度指南与出生星盘', '查看你的星座年度主题，探索西方星盘、八字和农历节气。', '查看 2027 星座指南', '浏览数字报告'],
    shop: ['数字商店', '个性化年度手账与照片日历', '用电子手账规划新一年，或把自己的照片和纪念日放进定制日历。', '查看电子手账', '查看照片日历'],
    studio: ['创作工作室', '把你的 2026 做成一本相册', '把一年的照片和留言整理成 PDF 纪念册，也可以用 Canvas 制作分享海报。', '制作年度相册', '打开 Canvas'],
  },
};

export const homeDirectoryCopy = {
  empty: {es:'Aún no hay perfiles públicos para mostrar.',en:'There are no public profiles to show yet.',pt:'Ainda não há perfis públicos para mostrar.',zh:'目前没有可展示的公开资料。'},
  eyebrow: {es:'Perfiles personales en Perú y Lima',en:'Personal profiles in Peru and Lima',pt:'Perfis pessoais no Peru e em Lima',zh:'秘鲁和利马的个人资料'},
  title: {es:'Descubre personas, historias y estilos de vida',en:'Discover people, stories and lifestyles',pt:'Descubra pessoas, histórias e estilos de vida',zh:'探索人物、故事和生活方式'},
  description: {es:'Encuentra perfiles públicos por ciudad, distrito e intereses.',en:'Find public profiles by city, district and interests.',pt:'Encontre perfis públicos por cidade, distrito e interesses.',zh:'按城市、地区和兴趣查找已公开的真实用户资料。'},
  explore: {es:'Explorar perfiles',en:'Explore profiles',pt:'Explorar perfis',zh:'查看真实用户'},
};

export const featuredAstro = [
  {path:'/astro/carta-natal',icon:'orbit',title:{es:'Carta natal',en:'Birth chart',pt:'Mapa astral',zh:'个人星盘'}},
  {path:'/astro/horoscopo-2027',icon:'star',title:{es:'Horóscopo 2027',en:'2027 horoscope',pt:'Horóscopo 2027',zh:'2027 年度运势'}},
  chineseTools.liuYao,
  chineseTools.meiHua,
  chineseTools.palm,
  chineseTools.face,
] as const;

export const featuredAstroTitle = {es:'Astrología y tradición china',en:'Astrology and Chinese traditions',pt:'Astrologia e tradições chinesas',zh:'星座与中国传统文化'};
export const featuredAstroReports = {es:'Informes PDF',en:'PDF reports',pt:'Relatórios em PDF',zh:'选购 PDF 报告'};
