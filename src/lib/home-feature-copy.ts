import type { SiteLanguage } from './site-language';

type FeatureCopy = [tab: string, title: string, description: string, primary: string, secondary: string];

export const creativeToolCopy: Record<SiteLanguage, [string, string, string, string, string]> = {
  es: ['Estudio creativo', 'Estudio Canvas', 'Álbum de recuerdos', 'Música con Suno', 'Video con Seedance'],
  en: ['Creative studio', 'Canvas studio', 'Memory book', 'Music with Suno', 'Video with Seedance'],
  pt: ['Estúdio criativo', 'Estúdio Canvas', 'Álbum de memórias', 'Música com Suno', 'Vídeo com Seedance'],
  zh: ['创作工作室', 'Canvas 设计', '数字纪念册', 'Suno 音乐', 'Seedance 视频'],
};

export const homeFeatureCopy: Record<SiteLanguage, {
  label: string; pause: string; play: string; previous: string; next: string;
  gifts: FeatureCopy; astro: FeatureCopy; shop: FeatureCopy; studio: FeatureCopy;
}> = {
  es: {
    label: 'Destacados de CitaFuego', pause: 'Pausar', play: 'Reanudar', previous: 'Anterior', next: 'Siguiente',
    gifts: ['Regalos', 'Amigo Secreto entre amigos', 'Sortea los nombres en privado o crea un calendario de Navidad con mensajes de tus amigos.', 'Organizar el sorteo', 'Crear un calendario'],
    astro: ['Astrología', 'Horóscopo 2027 y carta natal', 'Lee el tema del año para tu signo. Explora también tu carta natal, BaZi y el calendario lunar.', 'Ver horóscopo 2027', 'Explorar informes'],
    shop: ['Tienda', 'Agendas y calendarios personalizados', 'Organiza el año con una agenda digital o un calendario con tus propias fotos y fechas.', 'Ver agendas', 'Ver calendario con fotos'],
    studio: ['Estudio', 'Tu 2026 en un álbum', 'Reúne fotos y mensajes de este año. Descarga un álbum PDF o crea un póster para compartir.', 'Crear mi álbum', 'Abrir Canvas'],
  },
  en: {
    label: 'CitaFuego highlights', pause: 'Pause', play: 'Resume', previous: 'Previous', next: 'Next',
    gifts: ['Gifts', 'Secret Santa with friends', 'Draw names privately or make a Christmas countdown with messages from your friends.', 'Organize a draw', 'Create a calendar'],
    astro: ['Astrology', '2027 horoscope and birth chart', 'Read the year’s theme for your sign. Explore your birth chart, BaZi, and the Chinese lunar calendar.', 'See the 2027 horoscope', 'Explore reports'],
    shop: ['Shop', 'Personalized planners and calendars', 'Plan the year with a digital planner or a calendar that features your own photos and dates.', 'See planners', 'See photo calendar'],
    studio: ['Studio', 'Your 2026 in a photo book', 'Collect the photos and notes that made your year. Download a PDF photo book or make a poster to share.', 'Make my photo book', 'Open Canvas'],
  },
  pt: {
    label: 'Destaques do CitaFuego', pause: 'Pausar', play: 'Retomar', previous: 'Anterior', next: 'Próximo',
    gifts: ['Presentes', 'Amigo secreto com os amigos', 'Sorteie os nomes em segredo ou crie um calendário de Natal com mensagens dos amigos.', 'Organizar sorteio', 'Criar calendário'],
    astro: ['Astrologia', 'Horóscopo 2027 e mapa natal', 'Leia o tema do ano para seu signo. Explore seu mapa natal, o BaZi e o calendário lunar chinês.', 'Ver horóscopo 2027', 'Explorar relatórios'],
    shop: ['Loja', 'Agendas e calendários personalizados', 'Organize o ano com uma agenda digital ou um calendário com suas fotos e datas.', 'Ver agendas', 'Ver calendário com fotos'],
    studio: ['Estúdio', 'Seu 2026 em um álbum', 'Reúna fotos e mensagens do ano. Baixe um álbum em PDF ou crie um pôster para compartilhar.', 'Criar meu álbum', 'Abrir Canvas'],
  },
  zh: {
    label: 'CitaFuego 精选', pause: '暂停', play: '继续播放', previous: '上一项', next: '下一项',
    gifts: ['数字礼物', '和朋友交换一份秘密礼物', '私密抽签分配送礼对象，或制作圣诞倒数日历，邀请朋友写下祝福。', '开始礼物抽签', '制作圣诞日历'],
    astro: ['星座与传统文化', '2027 星座年度指南与出生星盘', '查看你的星座年度主题，探索西方星盘、八字和农历节气。', '查看 2027 星座指南', '浏览数字报告'],
    shop: ['数字商店', '个性化年度手账与照片日历', '用电子手账规划新一年，或把自己的照片和纪念日放进定制日历。', '查看电子手账', '查看照片日历'],
    studio: ['创作工作室', '把你的 2026 做成一本相册', '把一年的照片和留言整理成 PDF 纪念册，也可以用 Canvas 制作分享海报。', '制作年度相册', '打开 Canvas'],
  },
};
