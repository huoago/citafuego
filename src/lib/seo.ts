import type { Metadata } from 'next';

export const SITE_URL='https://citafuego.com';
export const SITE_NAME='CitaFuego';
export const DEFAULT_TITLE='CitaFuego — Herramientas gratis, astrología y regalos digitales';
export const DEFAULT_DESCRIPTION='Convierte imágenes y PDF, consulta tu carta astral y crea regalos digitales. Gratis, sin cuenta y sin subir tus archivos.';

export const PUBLIC_INDEXABLE_ROUTES=[
  '/',
  '/fitness',
  '/fitness/territorio',
  '/fitness/puntos',
  '/community-guidelines',
  '/help',
  '/safety',
  '/terminos',
  '/privacidad',
  '/explorar',
  '/seguridad-privacidad',
  '/blog-info',
  '/stories-info',
  '/boost',
  '/invite',
  '/peru',
  '/callao',
  '/ciudades',
  '/lima',
  '/arequipa',
  '/cusco',
  '/trujillo',
  '/perfiles-destacados',
  '/crear-perfil',
  '/ayuda',
  '/reembolsos',
  '/cookies',
  '/libro-de-reclamaciones',
  '/contacto',
  '/publicidad',
];

export const PRIVATE_ROUTE_PREFIXES=[
  '/admin','/api','/chat','/chat-privado','/chats','/messages','/account','/cuenta','/configuracion','/settings',
  '/verification','/verificacion','/private-album','/album-privado','/perfil','/matches','/likes','/para-ti','/descubrir',
  '/guardados','/albumes','/premium','/onboarding','/registro/completar','/bloqueados','/reportes','/usuario','/citas','/me','/invitar',
];

export function absoluteUrl(path='/'){
  return new URL(path,SITE_URL).toString();
}

export function publicMetadata({title,description,path,image='/opengraph-image'}:{title:string;description:string;path:string;image?:string}):Metadata{
  const canonical=absoluteUrl(path);
  const imageUrl=absoluteUrl(image);
  return {
    title,
    description,
    alternates:{canonical},
    openGraph:{
      type:'website',
      url:canonical,
      siteName:SITE_NAME,
      locale:'es_PE',
      title,
      description,
      images:[{url:imageUrl,width:1200,height:630,alt:`${SITE_NAME}: ${title}`}],
    },
    twitter:{card:'summary_large_image',title,description,images:[imageUrl]},
    robots:{index:true,follow:true},
  };
}

export const privateMetadata:Metadata={
  robots:{index:false,follow:false,noarchive:true,nosnippet:true},
};
