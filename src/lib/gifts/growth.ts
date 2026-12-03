export const GIFT_GROWTH = {
  'amigo-secreto': {
    title: 'Amigo Secreto', path: '/gifts/amigo-secreto',
    channels: ['whatsapp', 'telegram', 'email'],
    use: 'Invita a tu equipo de trabajo, a tu familia o a tu grupo de amigos. Comparte la invitación del evento y entrega los códigos personales por separado.',
    link: '/gifts/ideas-para-grupos#intercambios', action: 'Organizar el intercambio de un grupo',
  },
  'sorteador-de-nombres': {
    title: 'Sorteador de nombres', path: '/gifts/sorteador-de-nombres',
    channels: ['whatsapp', 'telegram', 'email'],
    use: 'Úsalo para elegir turnos en clase, repartir tareas o sacar nombres en una dinámica. Comparte la herramienta con docentes y organizadores.',
    link: '/gifts/ideas-para-grupos#clases', action: 'Ideas para clases y eventos',
  },
  crear: {
    title: 'Calendario de Adviento', path: '/gifts/crear',
    channels: ['whatsapp', 'native', 'email'],
    use: 'Envía el enlace de invitación por WhatsApp. Desde tu calendario puedes descargar un póster 9:16 para Instagram Stories o TikTok.',
    link: '/gifts/navidad', action: 'Ideas y herramientas de Navidad',
  },
  'ruleta-de-nombres': {
    title: 'Ruleta de nombres', path: '/gifts/ruleta-de-nombres',
    channels: ['facebook', 'telegram', 'native'],
    use: 'Proyecta la ruleta en clase o durante eventos y transmisiones. Comparte el enlace para que otros grupos hagan su propio sorteo.',
    link: '/gifts/ideas-para-grupos#clases', action: 'Dinámicas para grupos',
  },
  'tarjetas-navidenas': {
    title: 'Tarjetas navideñas', path: '/gifts/tarjetas-navidenas',
    channels: ['whatsapp', 'facebook', 'native', 'email'],
    use: 'Descarga tu tarjeta cuadrada para Facebook o vertical para Instagram. Comparte la imagen o envía el editor a tus contactos.',
    link: '/gifts/navidad', action: 'Más ideas de Navidad',
  },
  cumpleanos: {
    title: 'Caja sorpresa de cumpleaños', path: '/gifts/cumpleanos',
    channels: ['whatsapp', 'native', 'email'],
    use: 'Invita a amigos o familiares a dejar un mensaje y usa el póster 9:16 de tu caja para preparar una historia o un video corto.',
    link: '/gifts/ideas-para-grupos#celebraciones', action: 'Ideas para preparar una sorpresa',
  },
} as const;

export type GrowthTool = keyof typeof GIFT_GROWTH;
export type GiftShareChannel = typeof GIFT_GROWTH[GrowthTool]['channels'][number];

export function giftGrowthLink(tool: GrowthTool, channel: GiftShareChannel) {
  const url = new URL(GIFT_GROWTH[tool].path, 'https://citafuego.com');
  url.searchParams.set('utm_source', channel === 'native' ? 'share_sheet' : channel);
  url.searchParams.set('utm_medium', channel === 'email' ? 'email' : 'referral');
  url.searchParams.set('utm_campaign', 'gifts_free_tools');
  url.searchParams.set('utm_content', tool);
  return url.toString();
}
