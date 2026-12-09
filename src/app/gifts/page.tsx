import { SceneView } from '@/components/immersive/scene-view';
import { freeAccess } from '@/lib/features/free-access';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { CreativeLinks } from '@/components/gifts/creative-links';
import { GiftsToolMatrix } from '@/components/gifts/gifts-tool-matrix';
import { PRODUCT_VERSION } from '@/lib/product-version';
import { formatGiftPrice, giftCheckoutEnabled } from '@/lib/gifts/catalog';
import { giftPriceOffers } from '@/lib/gifts/price-offers';
import { getGiftCheckoutConfiguration } from '@/lib/gifts/sales';
import { InterfaceTile } from '@/components/interface/tile';

export const dynamic='force-dynamic';
export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Regalos digitales con amigos | CitaFuego Gifts',
    description: 'Crea calendarios de Adviento, muros de deseos, cajas sorpresa y cápsulas del tiempo gratis. Invita a tus amigos a dejar mensajes secretos sin registro.',
    path: '/gifts',
  }),
  alternates: {
    canonical: absoluteUrl('/gifts'),
    languages: {
      'es-PE': '/gifts',
      en: '/en/gifts',
      pt: '/pt/gifts',
      'zh-Hans': '/zh/gifts',
      'x-default': '/gifts',
    },
  },
};

type Template={id:string;kind:string;label:Record<string,string>;description:Record<string,string>;defaultSlots:number;isPremium:boolean;themeCss:string};

export default async function GiftsCenterPage(){
  const [prices, payment]=freeAccess ? [[],null] as const : await Promise.all([giftPriceOffers(),getGiftCheckoutConfiguration().catch(()=>null)]);
  const enabled=payment?.live ? prices.filter(offer=>giftCheckoutEnabled(offer.sku)&&offer.sellable) : [];
  const supabase=await createClient();
  const {data}=await supabase.rpc('gift_list_templates');
  const templates=(Array.isArray((data as {templates?:Template[]}|null)?.templates)?((data as {templates:Template[]}).templates):[]) as Template[];
  const featured=templates.filter(t=>['advent_christmas_24','new_year_wish_wall','birthday_surprise_box'].includes(t.id));
  const more=templates.filter(t=>!featured.includes(t));
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')}]};
  return <main className="legalPage publicShowcase">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <header className="publicGiftIntro">
      <h1>Regalos digitales que tus amigos llenan de mensajes</h1>
      <p>Crea un regalo, comparte un enlace y deja que las personas que quieres dejen mensajes secretos. Cada uno se abre en la fecha que tú eliges.</p>
      <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear">Crear mi regalo gratis</Link><Link className="ghostButton" href="/events">Calendario de eventos</Link></div>
    </header>

    <section className="giftPanel"><p className="eyebrow">NUEVO · REGALO DE PAREJA</p><h2>Nuestra historia</h2><p>Una carta, fotos, música, recuerdos, lugares y una sorpresa final. Crea un regalo íntimo y entrégalo en una tarjeta con QR.</p><Link className="ctaButton" href="/gifts/historia">Crear nuestra historia ↗</Link></section>
    <GiftsToolMatrix />
    <CreativeLinks />
    <SceneView kind="gifts" compact/>
    <p><Link href="/gifts/navidad">Explorar Navidad</Link> · <Link href="/gifts/temas">Ver muestras de temas y regalos</Link></p>
    <h2>Productos destacados</h2>
    <div className="interfaceTiles">
      {featured.map(t=><InterfaceTile key={t.id} href={`/gifts/crear?tpl=${t.id}`} icon={t.id === 'birthday_surprise_box' ? 'cake' : 'calendar'}
        name={t.label.es} description={t.description.es} detail={`${t.defaultSlots} casillas · gratis`}/>)}
    </div>
    <h2>Todos los regalos</h2>
    <div className="interfaceTiles">
      {more.map(t=><InterfaceTile key={t.id} href={`/gifts/crear?tpl=${t.id}`} icon="gift" name={t.label.es}
        description={t.description.es} detail={`${t.defaultSlots} casillas · gratis`}/>)}
    </div>
    <h2>¿Cómo funciona?</h2>
    <ol>
      <li><strong>Crea</strong> un calendario o caja sorpresa en menos de un minuto (sin registro).</li>
      <li><strong>Comparte</strong> el enlace por WhatsApp, Instagram, TikTok o donde quieras.</li>
      <li><strong>Tus amigos dejan mensajes secretos</strong> en las casillas libres (máx. 200 caracteres, hasta 3 por persona).</li>
      <li><strong>Abre los mensajes</strong> al instante, uno por día o todos juntos en la fecha elegida, según la plantilla.</li>
    </ol>
    <h2>Preguntas frecuentes</h2>
    <p><strong>¿Es gratis?</strong> Sí: crear, compartir, escribir y desbloquear es 100% gratis y sin registro. {freeAccess && 'Los temas, el póster dorado y el álbum HD también son gratis.'} {enabled.length > 0 && <> Complementos con Yape: {enabled.map(({ name, amountMinor }) =>
      `${name} ${formatGiftPrice(amountMinor)}`).join(', ')}.</>}</p>
    <p><strong>¿Mis amigos necesitan cuenta?</strong> No. Solo abren el enlace y escriben su mensaje.</p>
    <p><strong>¿Pueden leer los mensajes antes de tiempo?</strong> El calendario entrega los mensajes cuando llega su fecha de desbloqueo, incluso para quien creó el regalo.</p>
    <p><strong>¿Qué pasa si perdí mi clave de administración?</strong> Guarda la clave que se muestra al crear. Si la pierdes, tu calendario sigue funcionando, pero no podrás administrarlo.</p>
    <p><Link href="/gifts/christmas-advent-calendar">Calendario de Adviento con amigos</Link> · <Link href="/gifts/new-year-wishes">Muro de deseos de Año Nuevo</Link> · <Link href="/gifts/birthday-surprise">Caja sorpresa de cumpleaños</Link> · <Link href="/privacidad">Privacidad</Link></p>
    <p className="giftHint">Versión {PRODUCT_VERSION}</p>
  </main>;
}
