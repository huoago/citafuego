import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Regalos de San Valentín digitales | CitaFuego Gifts',
  description: 'Prepara una sorpresa de San Valentín con mensajes de amor y amistad: caja sorpresa, carta secreta y más. Gratis, sin registro, para el 14 de febrero.',
  path: '/gifts/valentines-day',
});

const faq=[
  ['¿Qué puedo crear?','Una caja sorpresa de San Valentín (varios mensajes que se abren juntos) o una carta secreta de una sola casilla con fecha personalizada.'],
  ['¿Es gratis?','Sí. Crear, compartir, escribir y desbloquear es 100% gratis.'],
  ['¿Mis amigos necesitan cuenta?','No: solo abren el enlace y escriben su mensaje (máx. 200 caracteres).'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'San Valentín','item':absoluteUrl('/gifts/valentines-day')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function ValentinesPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">💌 CitaFuego Gifts · 14 de febrero</p>
    <h1>Regalos de San Valentín digitales</h1>
    <p className="giftLead">Reúne mensajes de amor y amistad en una caja sorpresa o una carta secreta y entrégalos el 14 de febrero, estés donde estés.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=valentine_box">Crear caja sorpresa</Link><Link className="ghostButton" href="/gifts/crear?tpl=love_letter_secret">Crear carta secreta</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Crea la caja o la carta en un minuto (sin registro).</li><li>Comparte el enlace con amigos, pareja o familia.</li><li>Cada persona deja su mensaje (anónimo si quiere).</li><li>Todo se revela en la fecha que elijas.</li></ol>
    <h2>Privacidad</h2>
    <p>Los mensajes permanecen sellados en el servidor hasta la fecha de apertura; nadie puede leerlos antes, ni siquiera tú.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/love-letters">Cartas de amor secretas</Link> · <Link href="/gifts/birthday-surprise">Caja sorpresa de cumpleaños</Link> · <Link href="/events">Calendario de eventos</Link></p>
  </main>;
}
