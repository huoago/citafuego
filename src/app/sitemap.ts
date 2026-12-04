import type { MetadataRoute } from 'next';
import { PUBLIC_INDEXABLE_ROUTES, absoluteUrl } from '@/lib/seo';
import { LIMA_DISTRICTS, CALLAO_DISTRICTS, SEO_GUIDES } from '@/lib/seo-content';

export default function sitemap():MetadataRoute.Sitemap{
  const staticRoutes:MetadataRoute.Sitemap=PUBLIC_INDEXABLE_ROUTES.map((path)=>({
    url:absoluteUrl(path),
    changeFrequency:path==='/'?'daily':'weekly',
    priority:path==='/'?1:0.7,
  }));
  const limaRoutes:MetadataRoute.Sitemap=[
    {url:absoluteUrl('/lima'),changeFrequency:'weekly',priority:0.9},
    ...LIMA_DISTRICTS.map((district)=>({url:absoluteUrl(`/lima/${district.slug}`),changeFrequency:'weekly' as const,priority:0.8})),
  ];
  const callaoRoutes:MetadataRoute.Sitemap=[
    {url:absoluteUrl('/callao'),changeFrequency:'weekly',priority:0.9},
    ...CALLAO_DISTRICTS.map((district)=>({url:absoluteUrl(`/callao/${district.slug}`),changeFrequency:'weekly' as const,priority:0.8})),
  ];
  const giftsRoutes:MetadataRoute.Sitemap=[
    {url:absoluteUrl('/gifts'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/gifts/canvas'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/gifts/album'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/gifts/crear'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/gifts/navidad'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/gifts/amigo-secreto'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/gifts/sorteador-de-nombres'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/ruleta-de-nombres'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/tarjetas-navidenas'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/cumpleanos'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/lista-de-deseos'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/generador-qr'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/generador-de-equipos'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/calculadora-de-edad'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/calculadora-de-aniversario'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/horoscopo-hoy'),changeFrequency:'daily',priority:0.8},
    {url:absoluteUrl('/astro/numerologia'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/astro/horoscopo-chino'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/astro'),changeFrequency:'daily',priority:0.9},
    {url:absoluteUrl('/astro/tarot-del-amor'),changeFrequency:'daily',priority:0.8},
    {url:absoluteUrl('/astro/compatibilidad-de-signos'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/verdad-o-reto'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/que-comer-hoy'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/tarjetas-de-cumpleanos'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/aleatorio'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/invitaciones-digitales'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/horoscopo-2027'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/tools/test-de-amistad'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/juegos-para-fiestas'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/poster'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/embed'),changeFrequency:'monthly',priority:0.6},
    {url:absoluteUrl('/tools/muro-de-felicitaciones'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/cinco-elementos'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/astro/iching'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/apps/enlace-whatsapp'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps/letras-bonitas'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps/nicknames'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/apps/imagenes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps/carta-de-amor'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/games'),changeFrequency:'daily',priority:0.9},
    {url:absoluteUrl('/games/tres-en-raya'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/games/memoria'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/games/piedra-papel-tijera'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/shop'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/gifts/christmas-advent-calendar'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/new-year-wishes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/birthday-surprise'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/valentines-day'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/love-letters'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/time-capsule'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/friendship-book'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/birthday-countdown'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/wedding-wishes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/events'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/events/peru'),changeFrequency:'weekly',priority:0.7},
    // English + Portuguese localized marketing pages (hreflang alternates set in metadata)
    {url:absoluteUrl('/en/gifts'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/en/gifts/christmas-advent-calendar'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/en/gifts/new-year-wishes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/en/gifts/birthday-surprise'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/en/events'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/pt/gifts'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/pt/gifts/christmas-advent-calendar'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/pt/gifts/new-year-wishes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/pt/gifts/birthday-surprise'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/pt/events'),changeFrequency:'weekly',priority:0.7},
  ];
  const guideRoutes:MetadataRoute.Sitemap=[
    {url:absoluteUrl('/guias'),changeFrequency:'weekly',priority:0.8},
    ...SEO_GUIDES.map((guide)=>({url:absoluteUrl(`/guias/${guide.slug}`),changeFrequency:'monthly' as const,priority:0.7})),
  ];
  return [...staticRoutes,...limaRoutes,...callaoRoutes,...giftsRoutes,...guideRoutes];
}
