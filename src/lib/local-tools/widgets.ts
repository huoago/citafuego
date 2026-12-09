export const widgets = [
  { slug: 'generador-qr', title: 'Generador de QR', original: '/tools/generador-qr' },
  { slug: 'generador-de-equipos', title: 'Generador de equipos', original: '/tools/generador-de-equipos' },
  { slug: 'aleatorio', title: 'Moneda y dados', original: '/tools/aleatorio' },
  { slug: 'que-comer-hoy', title: '¿Qué comemos?', original: '/tools/que-comer-hoy' },
  { slug: 'poster', title: 'Pósters', original: '/tools/poster' },
  { slug: 'horoscopo-hoy', title: 'Horóscopo de hoy', original: '/astro/horoscopo-hoy' },
  { slug: 'tarot-del-amor', title: 'Tarot del amor', original: '/astro/tarot-del-amor' },
] as const;

export function isToolWidget(path: string) {
  return widgets.some(widget => path === '/tools/widget/' + widget.slug);
}
