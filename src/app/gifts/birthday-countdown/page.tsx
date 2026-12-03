import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Cuenta regresiva de cumpleaños con mensajes | CitaFuego Gifts',
  description: 'Crea una cuenta regresiva de cumpleaños: un mensaje por día hasta el gran día. Gratis, sin registro, con desbloqueo diario automático.',
  path: '/gifts/birthday-countdown',
});

const faq=[
  ['¿Cuántos días dura?','De 3 a 15 días: tú eliges el número de casillas y la fecha de inicio.'],
  ['¿Cómo se desbloquea?','Una casilla por día a medianoche en la zona horaria elegida. Nadie puede leer antes de su fecha.'],
  ['¿Es gratis?','Sí, completamente gratis y sin registro.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Cuenta regresiva de cumpleaños','item':absoluteUrl('/gifts/birthday-countdown')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function BirthdayCountdownPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎂 CitaFuego Gifts · Cumpleaños</p>
    <h1>Cuenta regresiva de cumpleaños con mensajes</h1>
    <p className="giftLead">Un mensaje por día hasta el gran día: amigos y familiares llenan las casillas y la persona homenajeada abre una cada día.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=birthday_countdown_7">Crear cuenta regresiva</Link><Link className="ghostButton" href="/gifts/crear?tpl=birthday_surprise_box">Caja sorpresa (todo junto)</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Elige el nombre y la fecha del cumpleaños.</li><li>Comparte el enlace con amigos y familia.</li><li>Cada uno deja su mensaje en una casilla.</li><li>Se abre una casilla por día hasta el cumpleaños.</li></ol>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/birthday-surprise">Caja sorpresa</Link> · <Link href="/events">Calendario de eventos</Link></p>
  </main>;
}
