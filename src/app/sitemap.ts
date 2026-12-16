import { pausedModule } from '@/lib/features/paused';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { isProfilePage, profilesEnabled } from '@/lib/features/profiles';
import { signs } from '@/lib/immersive/zodiac';
import type { MetadataRoute } from 'next';
import { PUBLIC_INDEXABLE_ROUTES, absoluteUrl } from '@/lib/seo';
import { LIMA_DISTRICTS, CALLAO_DISTRICTS, SEO_GUIDES } from '@/lib/seo-content';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';

export default function sitemap():MetadataRoute.Sitemap{
  const staticRoutes:MetadataRoute.Sitemap=PUBLIC_INDEXABLE_ROUTES.filter(path => profilesEnabled || !isProfilePage(path)).map((path)=>({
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
    {url:absoluteUrl('/zh/gifts'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/canvas'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/gifts/album'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/gifts/crear'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/marca'),changeFrequency:'monthly',priority:0.7},
    {url:absoluteUrl('/estudio'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/experiencias'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/gifts/navidad'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/gifts/amigo-secreto'),changeFrequency:'weekly',priority:0.9},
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
    {url:absoluteUrl('/ai'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/github-projects'),changeFrequency:'daily',priority:0.8},
    {url:absoluteUrl('/tools'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/tools/imagenes'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/pdf'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/texto'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/tiktok'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/multimedia'),changeFrequency:'weekly',priority:0.8},
    ...signs.map(([key])=>({url:absoluteUrl('/astro/signos/'+key),changeFrequency:'monthly' as const,priority:0.65})),
    {url:absoluteUrl('/astro'),changeFrequency:'daily',priority:0.9},
    {url:absoluteUrl('/astro/bazi'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/carta-natal'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/calendario-lunar'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/zi-wei'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/cielo'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/sinastria'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/feng-shui'),changeFrequency:'monthly',priority:0.7},
    {url:absoluteUrl('/astro/autoexploracion'),changeFrequency:'monthly',priority:0.7},
    {url:absoluteUrl('/astro/metodos'),changeFrequency:'monthly',priority:0.6},
    {url:absoluteUrl('/astro/tarot-del-amor'),changeFrequency:'daily',priority:0.8},
    {url:absoluteUrl('/astro/compatibilidad-de-signos'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/que-comer-hoy'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/tarjetas-de-cumpleanos'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/tools/aleatorio'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/invitaciones-digitales'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/horoscopo-2027'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/tools/poster'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/tools/embed'),changeFrequency:'monthly',priority:0.6},
    {url:absoluteUrl('/tools/muro-de-felicitaciones'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/cinco-elementos'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/astro/iching'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/astro/liu-yao'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/mei-hua'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/quiromancia-china'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/fisonomia-china'),changeFrequency:'monthly',priority:0.8},
    {url:absoluteUrl('/astro/tradicion-fuentes'),changeFrequency:'monthly',priority:0.6},
    {url:absoluteUrl('/apps'),changeFrequency:'weekly',priority:0.9},
    {url:absoluteUrl('/apps/enlace-whatsapp'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps/letras-bonitas'),changeFrequency:'weekly',priority:0.8},
    {url:absoluteUrl('/apps/nicknames'),changeFrequency:'weekly',priority:0.7},
    {url:absoluteUrl('/apps/carta-de-amor'),changeFrequency:'weekly',priority:0.7},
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
  const shopProductRoutes:MetadataRoute.Sitemap=SHOP_PRODUCTS.filter(p=>isLaunchSku(p.sku)).map((p)=>({
    url:absoluteUrl(`/shop/${p.slug}`),changeFrequency:'monthly' as const,priority:0.6,
  }));
  return [...staticRoutes,...(profilesEnabled ? [...limaRoutes,...callaoRoutes] : []),...giftsRoutes,...guideRoutes,...shopProductRoutes].filter(entry=>!pausedModule(new URL(entry.url).pathname));
}
