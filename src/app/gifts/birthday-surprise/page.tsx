import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Caja Sorpresa de Cumpleaños online | CitaFuego Gifts',
    description: 'Crea una caja sorpresa de cumpleaños: tus amigos dejan mensajes secretos y la persona homenajeada los abre cuando tú decidas. Gratis, sin registro.',
    path: '/gifts/birthday-surprise',
  }),
  alternates: {
    languages: {
      en: '/en/gifts/birthday-surprise',
      pt: '/pt/gifts/birthday-surprise',
      'x-default': '/gifts/birthday-surprise',
    },
  },
};

const faq=[
  ['¿Cuándo se abren los mensajes?','Tú eliges: todos juntos el día del cumpleaños o uno por día en una cuenta regresiva.'],
  ['¿Es gratis?','Sí, completamente gratis y sin registro para todos.'],
  ['¿Puede ser anónimo?','Sí: cada persona puede marcar “mensaje anónimo” al escribir.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Caja sorpresa de cumpleaños','item':absoluteUrl('/gifts/birthday-surprise')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function BirthdaySurprisePage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎂 CitaFuego Gifts · Cumpleaños</p>
    <h1>Caja Sorpresa de Cumpleaños</h1>
    <p className="giftLead">Un regalo colectivo digital: todos los que quieren a la persona dejan su mensaje secreto y la caja se abre el gran día, sin importar en qué país estén.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=birthday_surprise_box">Crear caja sorpresa gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Elige el nombre de la persona y la fecha de apertura.</li><li>Comparte el enlace con amigos y familiares.</li><li>Cada uno deja un mensaje (o varios, hasta 3).</li><li>La caja se abre cuando tú decidas: todos los mensajes a la vez.</li></ol>
    <h2>Privacidad</h2>
    <p>Los mensajes permanecen sellados hasta la apertura; nadie puede leerlos antes, ni siquiera tú.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/christmas-advent-calendar">Calendario de Adviento</Link> · <Link href="/gifts/new-year-wishes">Muro de Año Nuevo</Link></p>
  </main>;
}
