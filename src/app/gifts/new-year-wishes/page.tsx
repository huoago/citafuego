import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Muro de Deseos de Año Nuevo gratis | CitaFuego Gifts',
    description: 'Crea un muro de deseos para Año Nuevo: tus amigos y familiares dejan sus mensajes y se revelan todos juntos al llegar el año nuevo. Gratis y sin registro.',
    path: '/gifts/new-year-wishes',
  }),
  alternates: {
    languages: {
      en: '/en/gifts/new-year-wishes',
      pt: '/pt/gifts/new-year-wishes',
      'x-default': '/gifts/new-year-wishes',
    },
  },
};

const faq=[
  ['¿Cómo funciona?','Creas el muro, compartes el enlace y todos dejan su deseo (máx. 200 caracteres). Los mensajes se revelan en la fecha que elijas: puedes hacer la cuenta regresiva y abrirlos todos en Año Nuevo.'],
  ['¿Es gratis?','Sí. Crear, compartir, escribir y desbloquear es 100% gratis.'],
  ['¿Necesitan cuenta mis invitados?','No: solo abren el enlace y escriben.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Muro de deseos de Año Nuevo','item':absoluteUrl('/gifts/new-year-wishes')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function NewYearWishesPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎆 CitaFuego Gifts · Año Nuevo</p>
    <h1>Muro de Deseos de Año Nuevo</h1>
    <p className="giftLead">Reúne los deseos de tus amigos y familiares en un solo lugar y revélalos todos juntos cuando empiece el año. Una tradición digital para equipos, familias y grupos de amigos.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=new_year_wish_wall">Crear mi muro gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Crea el muro en un minuto (sin registro).</li><li>Comparte el enlace por WhatsApp o redes.</li><li>Cada persona deja su deseo para el nuevo año.</li><li>Los deseos se revelan en la fecha y hora que elijas.</li></ol>
    <h2>Privacidad</h2>
    <p>Los deseos permanecen sellados en el servidor hasta la fecha de revelación: nadie, ni el creador, puede leerlos antes.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/christmas-advent-calendar">Calendario de Adviento con amigos</Link> · <Link href="/gifts/birthday-surprise">Caja sorpresa de cumpleaños</Link></p>
  </main>;
}
