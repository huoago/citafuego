import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Eventos y fechas especiales en Perú | CitaFuego Gifts',
  description: 'Fechas especiales en Perú para regalar: Navidad, Año Nuevo, San Valentín, Día de la Madre, Fiestas Patrias, Día del Padre y más. Planifica tu regalo digital.',
  path: '/events/peru',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Eventos','item':absoluteUrl('/events')},{'@type':'ListItem','position':3,'name':'Perú','item':absoluteUrl('/events/peru')}]};

const peru=[
  ['Navidad','25 de diciembre · Adviento desde el 1 de diciembre','Calendario de Adviento con amigos, muro de deseos','/gifts/crear?tpl=advent_christmas_24'],
  ['Año Nuevo','1 de enero · cuenta regresiva desde el 26 de diciembre','Muro de deseos, cuenta regresiva de 7 días','/gifts/crear?tpl=new_year_wish_wall'],
  ['San Valentín','14 de febrero','Caja sorpresa de amor y amistad','/gifts/crear?tpl=valentine_box'],
  ['Día de la Madre (Perú)','Segundo domingo de mayo','Caja sorpresa, libro de la amistad','/gifts/crear?tpl=friendship_book'],
  ['Día del Padre (Perú)','Tercer domingo de junio','Caja sorpresa, muro de agradecimiento','/gifts/crear?tpl=friendship_book'],
  ['Fiestas Patrias','28 y 29 de julio','Muro de saludos patrios','/gifts/crear?tpl=peru_fiestas_patrias'],
  ['Cumpleaños','Todo el año','Caja sorpresa y cuenta regresiva de cumpleaños','/gifts/crear?tpl=birthday_surprise_box'],
] as const;

export default function PeruEventsPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">🇵🇪 CitaFuego Gifts · Perú</p>
    <h1>Fechas especiales en Perú</h1>
    <p>Planifica tus regalos digitales con el calendario peruano. Los mensajes se pueden dejar con semanas de anticipación y se revelan en la fecha elegida.</p>
    <div className="giftTemplateGrid">
      {peru.map(([name,when,what,href])=><Link key={name} className="giftTemplateCard" href={href}><strong>{name}</strong><small>{when}</small><span className="giftTemplateMeta">{what}</span></Link>)}
    </div>
    <h2>Sobre este calendario</h2>
    <p>Fechas fijas verificadas de calendario público. Las fechas móviles (Día de la Madre, Día del Padre) se indican como aproximación anual y se actualizan cada temporada. Este centro de eventos se ampliará con la base global de festividades (24 meses, 15+ países) en la fase P1.</p>
    <p><Link href="/events">Todos los eventos</Link> · <Link href="/gifts">Centro de regalos</Link> · <Link href="/gifts/crear">Crear sorpresa</Link></p>
  </main>;
}
