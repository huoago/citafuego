import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Calendario de Adviento con Amigos gratis | CitaFuego Gifts',
    description: 'Crea tu calendario de Navidad gratis: invita a tus amigos a dejar mensajes secretos en 24 casillas y descubre una sorpresa cada día hasta Navidad. Sin registro.',
    path: '/gifts/christmas-advent-calendar',
  }),
  alternates: {
    languages: {
      en: '/en/gifts/christmas-advent-calendar',
      pt: '/pt/gifts/christmas-advent-calendar',
      'x-default': '/gifts/christmas-advent-calendar',
    },
  },
};

const faq=[
  ['¿Es gratis?','Sí. Crear el calendario, compartir el enlace, dejar mensajes y desbloquear una casilla por día es 100% gratis y sin registro.'],
  ['¿Mis amigos necesitan una cuenta?','No. Cada persona solo abre el enlace, elige una casilla libre y escribe su mensaje (máx. 200 caracteres, hasta 3 casillas por persona).'],
  ['¿Puedo leer los mensajes antes de tiempo?','No. El contenido se guarda protegido en el servidor y solo se entrega cuando llega la fecha de cada casilla. Ni siquiera tú puedes abrirlas antes.'],
  ['¿Cuántas casillas tiene?','Puedes elegir 7, 12 o 24 días, o fijar fechas personalizadas y zona horaria.'],
  ['¿Se puede escribir de forma anónima?','Sí: al dejar el mensaje puedes marcar “mensaje anónimo”.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Calendario de Adviento con amigos','item':absoluteUrl('/gifts/christmas-advent-calendar')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function AdventLandingPage(){
  return <main className="legalPage">
    <GiftAdSlot slotKey="gifts-tool-adviento" showVacancy={false}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎄 CitaFuego Gifts · Navidad</p>
    <h1>Calendario de Adviento con Amigos</h1>
    <p className="giftLead">Crea tu calendario de Navidad gratis, invita a tus amigos a dejar mensajes secretos y descubre una nueva sorpresa cada día. Sin registro, sin app, desde cualquier teléfono.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=advent_christmas_24">Crear mi calendario gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol>
      <li>Elige tu nombre y el número de casillas (7, 12 o 24).</li>
      <li>Comparte el enlace por WhatsApp, Instagram, TikTok o correo.</li>
      <li>Tus amigos eligen casillas libres y dejan mensajes secretos (texto, emojis y pegatinas).</li>
      <li>Desde el 1 de diciembre (o la fecha que elijas) se abre una casilla por día a medianoche en tu zona horaria.</li>
    </ol>
    <h2>Para quién es</h2>
    <p>Parejas a distancia, familias en distintos países, grupos de amigos, compañeros de trabajo y comunidades: cualquier grupo que quiera acompañarse en Navidad con mensajes personales en lugar de tarjetas genéricas.</p>
    <h2>Privacidad y seguridad</h2>
    <p>Las casillas con mensaje muestran solo “regalo recibido” y su fecha de apertura hasta que llega el momento. El contenido nunca se envía al navegador antes de la fecha de desbloqueo; la verificación ocurre en el servidor. Las páginas de regalos privados están marcadas noindex para los buscadores.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/new-year-wishes">Muro de deseos de Año Nuevo</Link> · <Link href="/gifts/birthday-surprise">Caja sorpresa de cumpleaños</Link> · <Link href="/events">Calendario de eventos</Link></p>
  </main>;
}
