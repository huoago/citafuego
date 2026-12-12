import { compactHomeCopy as copy } from './home-feature-copy';
import type { SiteTranslation } from './site-language';

export const mascots=[
  {name:'Brasa',href:'/tools',label:copy.tools,color:'#ffc06d',detail:{es:'Convierte archivos, genera QR y descarga publicaciones de TikTok.',en:'Convert files, create QR codes and download TikTok posts.',pt:'Converta arquivos, crie códigos QR e baixe publicações do TikTok.',zh:'转换文件、生成二维码，也能下载公开 TikTok 内容。'}},
  {name:'Luma',href:'/shop',label:copy.products,color:'#e9e5ff',detail:{es:'Agendas, calendarios, informes y regalos digitales para compartir.',en:'Digital planners, calendars, reports and gifts to share.',pt:'Agendas, calendários, relatórios e presentes digitais para compartilhar.',zh:'探索数字日程本、定制日历、报告与可分享的数字礼物。'}},
  {name:'Nox',href:'/ai',label:copy.ai,color:'#cfc9de',detail:{es:'Encuentra herramientas de IA para escribir, crear imágenes y producir video.',en:'Find AI tools for writing, images and video.',pt:'Encontre ferramentas de IA para texto, imagens e vídeo.',zh:'查找写作、图片生成和视频制作的免费 AI 工具。'}},
  {name:'Onda',href:'/tools/pdf',label:{es:'Archivos y PDF',en:'Files and PDF',pt:'Arquivos e PDF',zh:'文件与 PDF'},color:'#83dcff',detail:{es:'Une, divide y convierte PDF en tu navegador.',en:'Merge, split and convert PDFs in your browser.',pt:'Junte, divida e converta PDF no navegador.',zh:'直接在浏览器中合并、拆分和转换 PDF。'}},
  {name:'Cereza',href:'/fitness',label:copy.fitness,color:'#ffadb7',detail:{es:'Entrena, registra tus rutas GPS y conquista territorios al correr, caminar o pedalear.',en:'Train, track your GPS routes and claim territory by running, walking or cycling.',pt:'Treine, registre suas rotas por GPS e conquiste territórios correndo, caminhando ou pedalando.',zh:'查看训练计划、记录 GPS 路线，还能跑步、步行或骑车占领地盘。'}},
  {name:'Vela',href:'/astro',label:copy.astro,color:'#dcbaff',detail:{es:'Explora cartas natales, horóscopos e I Ching.',en:'Explore birth charts, horoscopes and I Ching.',pt:'Explore mapas astrais, horóscopos e I Ching.',zh:'查看星盘、运势与易经内容。'}},
] as const;


export const orbitCopy = {
  es: { invite: 'Explora con los dragones', close: 'Cerrar vista previa', play: 'Reanudar animación', pause: 'Pausar animación' },
  en: { invite: 'Explore with the dragons', close: 'Close preview', play: 'Resume animation', pause: 'Pause animation' },
  pt: { invite: 'Explore com os dragões', close: 'Fechar prévia', play: 'Retomar animação', pause: 'Pausar animação' },
  zh: { invite: '和小火龙一起探索', close: '关闭模块预览', play: '继续播放动画', pause: '暂停动画' },
};

export const openCopy={es:'Abrir módulo',en:'Open section',pt:'Abrir seção',zh:'打开模块'};

export const board={
  es:{title:'¿Qué función gratis te gustaría encontrar aquí?', label:'Tu idea', placeholder:'Por ejemplo, una herramienta para…', send:'Enviar idea',close:'Cerrar tablón',public:'Ideas de la comunidad',note:'Puedes escribir sin crear una cuenta. Las ideas públicas pasan por revisión.',empty:'Las ideas aprobadas aparecerán aquí.',sent:'Recibimos tu idea. ¡Gracias por compartirla!',limited:'Has enviado varias ideas. Vuelve a intentarlo más tarde.',invalid:'Escribe entre 8 y 500 caracteres.',unavailable:'No pudimos enviar la idea. Inténtalo de nuevo.'},
  en:{title:'What free feature would you like to see here?',label:'Your idea',placeholder:'For example, a tool that…',send:'Send idea',close:'Close board',public:'Community ideas',note:'Post as a guest. Public ideas are reviewed before publication.',empty:'Approved ideas will appear here.',sent:'We received your idea. Thanks for sharing!',limited:'You have sent several ideas. Try again later.',invalid:'Write between 8 and 500 characters.',unavailable:'We could not send your idea. Try again.'},
  pt:{title:'Qual recurso gratuito você gostaria de encontrar aqui?',label:'Sua ideia',placeholder:'Por exemplo, uma ferramenta para…',send:'Enviar ideia',close:'Fechar mural',public:'Ideias da comunidade',note:'Publique como visitante. As ideias públicas passam por revisão.',empty:'As ideias aprovadas aparecerão aqui.',sent:'Recebemos sua ideia. Obrigado por compartilhar!',limited:'Você enviou várias ideias. Tente novamente mais tarde.',invalid:'Escreva entre 8 e 500 caracteres.',unavailable:'Não foi possível enviar a ideia. Tente novamente.'},
  zh:{title:'你需要我的网站提供什么免费功能',label:'你的建议',placeholder:'例如，我想要一个可以……的工具',send:'提交留言',close:'关闭留言板',public:'大家的建议',note:'无需注册即可留言，审核通过后显示在留言板。',empty:'通过审核的留言将显示在这里。',sent:'已收到你的留言，谢谢分享！',limited:'你已提交多条留言，请稍后再试。',invalid:'请输入 8 至 500 个字符。',unavailable:'留言提交失败，请重试。'},
} as const;

export const items:{title:SiteTranslation;href:string;key:string}[]=[
  {title:{es:'Descargar TikTok',en:'Download TikTok',pt:'Baixar TikTok',zh:'TikTok 下载'},href:'/tools/tiktok',key:'mp4 mp3 fotos tiktok 抖音 下载'},
  {title:{es:'Unir o convertir PDF',en:'Merge or convert PDF',pt:'Juntar ou converter PDF',zh:'合并或转换 PDF'},href:'/tools/pdf',key:'pdf unir convertir word merge split 合并 拆分'},
  {title:{es:'Convertir imágenes',en:'Convert images',pt:'Converter imagens',zh:'图片格式转换'},href:'/tools/imagenes',key:'png webp jpg svg resize compress 图片 压缩'},
  {title:{es:'Convertir audio y video',en:'Convert audio and video',pt:'Converter áudio e vídeo',zh:'音视频转换'},href:'/tools/multimedia',key:'audio mp4 mp3 gif wav ogg encode 视频 音频'},
  {title:{es:'Convertir texto y datos',en:'Convert text and data',pt:'Converter texto e dados',zh:'文本和数据转换'},href:'/tools/texto',key:'csv json yaml xml markdown base64 数据'},
  {title:{es:'Crear un QR',en:'Create a QR code',pt:'Criar QR',zh:'生成二维码'},href:'/tools/generador-qr',key:'qr wifi generador 二维码'},
  {title:{es:'Calcular mi carta astral',en:'Calculate my birth chart',pt:'Calcular meu mapa astral',zh:'计算本命星盘'},href:'/astro/carta-natal',key:'astro carta nacimiento birth chart 星座 星盘'},
  {title:{es:'Horóscopo de hoy',en:'Today’s horoscope',pt:'Horóscopo de hoje',zh:'今日运势'},href:'/astro/horoscopo-hoy',key:'hoy signos 今日 星座'},
  {title:{es:'I Ching',en:'I Ching',pt:'I Ching',zh:'易经与占卜'},href:'/astro/iching',key:'iching oraculo 易经 算卦 占卜'},
  {title:{es:'Diseñar una tarjeta',en:'Design a card',pt:'Criar um cartão',zh:'设计贺卡'},href:'/gifts/canvas',key:'regalo tarjeta canvas greeting 贺卡 礼物'},
  {title:{es:'Conquistar territorio',en:'Claim territory',pt:'Conquistar território',zh:'多人占地盘'},href:'/fitness/territorio',key:'fitness correr gps bicicleta running 骑行 跑步 走路'},
  {title:copy.products,href:'/shop',key:'agenda calendario pdf planner regalos gifts presentes 日程 日历 数字礼物'},
  {title:copy.ai,href:'/ai',key:'video fotos oficina inteligencia ai 图片 免费视频'},
  {title:copy.github,href:'/github-projects',key:'tendencias github semanal mensual proyectos 热门'},
];

export const ui={
  es:{search:'Buscar una herramienta',random:'Sorpréndeme',placeholder:'Prueba PDF, TikTok o carta astral',empty:'No hay resultados.',close:'Cerrar búsqueda',open:'Abrir enlace'},
  en:{search:'Find a tool',random:'Surprise me',placeholder:'Try PDF, TikTok or birth chart',empty:'No results.',close:'Close search',open:'Open link'},
  pt:{search:'Buscar uma ferramenta',random:'Surpreenda-me',placeholder:'Experimente PDF, TikTok ou mapa astral',empty:'Sem resultados.',close:'Fechar busca',open:'Abrir link'},
  zh:{search:'快速查找工具',random:'随机探索',placeholder:'试试 PDF、TikTok 或星盘',empty:'没有匹配结果。',close:'关闭搜索',open:'打开链接'},
};
