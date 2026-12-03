import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Eventos y fechas especiales | CitaFuego Gifts',
  description: 'Calendario de fechas especiales para crear regalos digitales: Navidad, Año Nuevo, cumpleaños, San Valentín y más. Activa tu campaña de regalos con anticipación.',
  path: '/events',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Eventos','item':absoluteUrl('/events')}]};

export default function EventsPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Eventos</p>
    <h1>Fechas especiales para regalar</h1>
    <p>Los regalos digitales funcionan mejor cuando se preparan con anticipación: tus amigos necesitan tiempo para dejar sus mensajes secretos. Usa este calendario para planificar la próxima sorpresa.</p>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=advent_christmas_24"><span className="giftTemplateEmoji">🎄</span><strong>Navidad · Calendario de Adviento</strong><small>24 días de mensajes secretos hasta el 25 de diciembre. Recomendado: crearlo antes del 1 de diciembre.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=new_year_wish_wall"><span className="giftTemplateEmoji">🎆</span><strong>Año Nuevo · Muro de deseos</strong><small>Todos dejan su deseo y se revelan juntos al empezar el año.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=birthday_surprise_box"><span className="giftTemplateEmoji">🎂</span><strong>Cumpleaños · Caja sorpresa</strong><small>Disponible todo el año: la caja se abre el gran día.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=valentine_box"><span className="giftTemplateEmoji">💌</span><strong>San Valentín · 14 de febrero</strong><small>Mensajes de amor y amistad para el día de los enamorados.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=time_capsule_2027"><span className="giftTemplateEmoji">🌌</span><strong>Cápsula del tiempo</strong><small>Sella mensajes hoy y ábrelos en una fecha futura.</small></Link>
      <Link className="giftTemplateCard" href="/events/peru"><span className="giftTemplateEmoji">🇵🇪</span><strong>Fiestas Patrias (Perú)</strong><small>Muro de saludos patrios para julio.</small></Link>
    </div>
    <h2>Planificación recomendada</h2>
    <p>Invita con 60 días de anticipación para eventos grandes (Navidad, Año Nuevo, San Valentín), 30 días para cumpleaños y 7–14 días para cajas sorpresa espontáneas. Los mensajes se pueden dejar en cualquier momento antes de la fecha de apertura.</p>
    <p><Link href="/gifts">Centro de regalos</Link> · <Link href="/gifts/crear">Crear sorpresa</Link></p>
  </main>;
}
