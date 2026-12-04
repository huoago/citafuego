import type { SiteLanguage } from './site-language';

type FeatureCopy = [tab: string, title: string, description: string, primary: string, secondary: string];

export const homeFeatureCopy: Record<SiteLanguage, {
  label: string; pause: string; play: string; previous: string; next: string;
  gifts: string; astro: FeatureCopy; shop: FeatureCopy; studio: FeatureCopy;
}> = {
  es: {
    label: 'Destacados de CitaFuego', pause: 'Pausar', play: 'Reanudar', previous: 'Anterior', next: 'Siguiente', gifts: 'Regalos',
    astro: ['Astrología', 'Astrología y cultura oriental', 'Explora tu carta BaZi, tu mapa natal occidental y el calendario lunar. Consulta tus resultados y descarga tus informes.', 'Explorar informes', 'Calcular mi BaZi'],
    shop: ['Tienda', 'Productos digitales personalizados', 'Elige entre calendarios, álbumes y ediciones de regalo que puedes personalizar.', 'Ver tienda', 'Ver temas de regalo'],
    studio: ['Estudio', 'Estudio creativo', 'Diseña en Canvas, arma un álbum o explora las herramientas de música y video.', 'Abrir Canvas', 'Crear un álbum'],
  },
  en: {
    label: 'CitaFuego highlights', pause: 'Pause', play: 'Resume', previous: 'Previous', next: 'Next', gifts: 'Gifts',
    astro: ['Astrology', 'Astrology and East Asian traditions', 'Explore your BaZi, Western birth chart, and lunar calendar. Read your results and download your reports.', 'Explore reports', 'Calculate my BaZi'],
    shop: ['Shop', 'Personalized digital products', 'Choose calendars, albums, and gift editions you can personalize.', 'Open shop', 'See gift themes'],
    studio: ['Studio', 'Creative studio', 'Design in Canvas, make an album, or explore music and video tools.', 'Open Canvas', 'Make an album'],
  },
  pt: {
    label: 'Destaques do CitaFuego', pause: 'Pausar', play: 'Retomar', previous: 'Anterior', next: 'Próximo', gifts: 'Presentes',
    astro: ['Astrologia', 'Astrologia e cultura oriental', 'Explore seu BaZi, seu mapa natal ocidental e o calendário lunar. Veja os resultados e baixe seus relatórios.', 'Explorar relatórios', 'Calcular meu BaZi'],
    shop: ['Loja', 'Produtos digitais personalizados', 'Escolha calendários, álbuns e edições de presente que você pode personalizar.', 'Abrir loja', 'Ver temas de presente'],
    studio: ['Estúdio', 'Estúdio criativo', 'Crie no Canvas, faça um álbum ou explore as ferramentas de música e vídeo.', 'Abrir Canvas', 'Criar um álbum'],
  },
  zh: {
    label: 'CitaFuego 精选', pause: '暂停', play: '继续播放', previous: '上一项', next: '下一项', gifts: '数字礼物',
    astro: ['星座与传统文化', '星座及东方传统文化数字报告', '排八字、查看西方星盘和农历节气，并下载个人报告。', '查看数字报告', '排我的八字'],
    shop: ['数字商店', '个性化数字商品', '挑选并定制数字日历、纪念册和礼物主题。', '进入商店', '浏览礼物主题'],
    studio: ['创作工作室', '创作工作室', '用 Canvas 设计作品、制作纪念册，或体验音乐与视频工具。', '打开 Canvas', '制作纪念册'],
  },
};
