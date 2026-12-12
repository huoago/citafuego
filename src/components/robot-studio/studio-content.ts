import type {InterfaceIconName} from '@/components/interface/icon';

export const robots=[
  {name:'Brasa',role:'Herramientas',color:'#ff801f',light:'#ffdf94',portrait:'brasa'},
  {name:'Luma',role:'Productos digitales',color:'#e0e5eb',light:'#d4c7ff',portrait:'luma'},
  {name:'Nox',role:'Directorio de IA',color:'#242833',light:'#ffbe58',portrait:'nox'},
  {name:'Onda',role:'Archivos y PDF',color:'#1475ef',light:'#a3f0ff',portrait:'onda'},
  {name:'Cereza',role:'Fitness y running',color:'#f13743',light:'#ffbcc5',portrait:'cereza'},
  {name:'Vela',role:'Astrología',color:'#8658f3',light:'#ead1ff',portrait:'vela'},
] as const;

export type RobotEyes='calm'|'focus'|'wink';
export type RobotFinish='gloss'|'matte'|'jelly';
export type RobotPose='idle'|'wave'|'type'|'point'|'nod';
export type StudioScene='hero'|'tools'|'search'|'together'|'team'|'customize'|'rooms'|'board'|'design'|'cta';
export type RobotAppearance={color:string;eyes:RobotEyes;finish:RobotFinish};

export const services:{name:string;detail:string;href:string;icon:InterfaceIconName;key:string}[]=[
  {name:'Imágenes',detail:'Convierte y ajusta archivos en tu navegador',href:'/tools/imagenes',icon:'canvas',key:'imagen png jpg webp foto'},
  {name:'PDF',detail:'Une, separa o convierte documentos',href:'/tools/pdf',icon:'file',key:'pdf documento archivo unir'},
  {name:'Texto y datos',detail:'JSON, CSV, YAML, XML y Base64',href:'/tools/texto',icon:'numbers',key:'texto datos json csv base64'},
  {name:'Audio y video',detail:'GIF, MP3, OGG y WAV',href:'/tools/multimedia',icon:'video',key:'multimedia audio video mp3 mp4 wav ogg gif'},
  {name:'IA gratis',detail:'Encuentra herramientas de terceros',href:'/ai',icon:'star',key:'ia ai video fotos buscar'},
  {name:'Carta astral',detail:'Calcula y explora tu carta natal',href:'/astro/carta-natal',icon:'orbit',key:'astrologia astrología carta horoscopo'},
  {name:'Estudio Canvas',detail:'Diseña y descarga una tarjeta',href:'/gifts/canvas',icon:'write',key:'diseño tarjeta canvas poster'},
  {name:'Regalos',detail:'Crea una sorpresa que puedas compartir',href:'/shop#regalos',icon:'gift',key:'regalo amigo secreto'},
  {name:'Navidad',detail:'Calendario de Adviento y regalos digitales',href:'/gifts/navidad',icon:'calendar',key:'navidad temporada adviento calendario'},
];

export const studioRooms=[
  {name:'Mesa de archivos',status:'Imagen, PDF y texto',href:'/tools',robot:0},
  {name:'Galería digital',status:'Agendas, informes y regalos',href:'/shop',robot:1},
  {name:'Mesa de ideas',status:'Directorio de IA',href:'/ai',robot:2},
  {name:'Zona de entrenamiento',status:'Running, rutas GPS y territorio',href:'/fitness',robot:4},
  {name:'Observatorio',status:'Cartas natales y signos',href:'/astro',robot:5},
] as const;
