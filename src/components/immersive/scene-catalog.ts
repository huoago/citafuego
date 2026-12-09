import { signs } from '@/lib/immersive/zodiac';

export type SceneKind = 'wheel' | 'zodiac' | 'crystal' | 'book' | 'converter' | 'studio' | 'gifts' | 'ai' | 'github';

export type SceneItem = { name: string; detail: string; mark: string; href: string; color?: string };

const zodiacItems=signs.map(([slug,name,mark,dates,element])=>({name,detail:dates+' · '+element,mark,href:'/astro/signos/'+slug}));

export const scenes: Record<SceneKind,{ title:string; action:string; items:SceneItem[] }> = {
  wheel:{title:'Explorar CitaFuego',action:'Abrir sección',items:[
    { name:'Astrología',detail:'Carta natal y doce signos',mark:'◈',href:'/astro' },
    { name:'Tradiciones',detail:'I Ching y guías orientales',mark:'\u4dc0',href:'/#tradiciones' },
    { name:'Productos digitales',detail:'Agendas, calendarios e informes',mark:'▤',href:'/shop' },
    { name:'Herramientas gratis',detail:'Imagen, PDF y texto en tu navegador',mark:'✣',href:'/tools' },
    { name:'Estudio creativo',detail:'Tarjetas, pósteres y álbumes',mark:'◇',href:'/#estudio' },
    { name:'Regalos',detail:'Crea algo para compartir',mark:'✦',href:'/gifts' },
  ]},
  zodiac:{title:'Rueda zodiacal',action:'Ver signo',items:zodiacItems},
  crystal:{title:'Explorar tradiciones',action:'Abrir herramienta',items:[
    {name:'I Ching',detail:'Explora los 64 hexagramas',mark:'\u4dc0',href:'/astro/iching',color:'#96e8d4'},
    {name:'Quiromancia',detail:'Guía de las líneas de la mano',mark:'✋︎',href:'/astro/quiromancia-china',color:'#f0c49b'},
    {name:'Fisonomía',detail:'Guía de las facciones',mark:'◉',href:'/astro/fisonomia-china',color:'#c3b4ef'},
    {name:'Liu Yao',detail:'Consulta de seis líneas',mark:'\u4dc1',href:'/astro/liu-yao',color:'#87cadd'},
    {name:'Mei Hua',detail:'Método de la flor del ciruelo',mark:'✾',href:'/astro/mei-hua',color:'#efb5cb'},
  ]},
  book:{title:'Hojea la colección',action:'Abrir producto',items:[
    {name:'Portada',detail:'Vista de la cubierta',mark:'✶',href:'/shop/agenda-digital'},
    {name:'Abrir agenda',detail:'Doble página de planificación',mark:'▤',href:'/shop/agenda-digital'},
    {name:'Pasar página',detail:'Vista mensual del calendario',mark:'▦',href:'/shop/calendario-personalizado'},
  ]},
  converter:{title:'Elige un formato',action:'Usar herramienta',items:[
    {name:'Imagen',detail:'JPG, PNG y WebP',mark:'IMG',href:'/tools/imagenes',color:'#98eccb'},
    {name:'PDF',detail:'Unir, dividir y convertir',mark:'PDF',href:'/tools/pdf',color:'#ffbe8a'},
    {name:'Texto',detail:'JSON, CSV y Base64',mark:'TXT',href:'/tools/texto',color:'#a7bbff'},
  ]},
  studio:{title:'Elige un lienzo',action:'Abrir editor',items:[
    {name:'Tarjeta',detail:'Diseña una tarjeta en Canvas',mark:'✿',href:'/gifts/canvas',color:'#f3b4cc'},
    {name:'Póster',detail:'Compón tu propio póster',mark:'✸',href:'/tools/poster',color:'#ecad7d'},
    {name:'Álbum',detail:'Ordena fotos y recuerdos',mark:'✦',href:'/gifts/album',color:'#aeb8f5'},
  ]},
  gifts:{title:'Crear un regalo',action:'Abrir editor',items:[
    {name:'Tarjeta',detail:'Dedicatoria y diseño',mark:'✿',href:'/gifts/canvas',color:'#f3b4cc'},
    {name:'Álbum',detail:'Fotos y recuerdos',mark:'✦',href:'/gifts/album',color:'#aeb8f5'},
    {name:'Póster',detail:'Composición para compartir',mark:'✸',href:'/tools/poster',color:'#ecad7d'},
  ]},
  ai:{title:'Explorar IA gratis',action:'Ver herramientas',items:[
    {name:'Productividad',detail:'Asistentes y herramientas de oficina',mark:'☷',href:'#office',color:'#a3ebda'},
    {name:'Imagen',detail:'Herramientas de generación visual',mark:'IMG',href:'#image',color:'#ebafce'},
    {name:'Vídeo',detail:'Herramientas de generación en vídeo',mark:'↗',href:'#video',color:'#b1b4ff'},
  ]},
  github:{title:'Explorar clasificaciones',action:'Ver clasificación',items:[
    {name:'General',detail:'Proyectos con mayor puntuación combinada',mark:'◎',href:'#overall',color:'#8dedcc'},
    {name:'Mensual',detail:'Proyectos populares del mes',mark:'◉',href:'#monthly',color:'#e9b894'},
    {name:'Semanal',detail:'Proyectos populares de la semana',mark:'◌',href:'#weekly',color:'#a9b5f4'},
  ]},
};
