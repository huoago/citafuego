import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Cartas de amor secretas online | CitaFuego Gifts',
  description: 'Escribe una carta de amor digital que se revela cuando tú decidas. Gratis, sin registro, con mensaje anónimo opcional y fecha de apertura personalizada.',
  path: '/gifts/love-letters',
});

const faq=[
  ['¿Cuándo se revela la carta?','Tú eliges la fecha y hora: un aniversario, un cumpleaños o cualquier momento especial.'],
  ['¿Es privada?','Sí: el contenido permanece sellado en el servidor y solo se entrega en la fecha elegida. La página es noindex para buscadores.'],
  ['¿Puede ser anónima?','Sí: quien escribe puede marcar “mensaje anónimo”.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Cartas de amor','item':absoluteUrl('/gifts/love-letters')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function LoveLettersPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">💌 CitaFuego Gifts · Cartas secretas</p>
    <h1>Cartas de amor secretas online</h1>
    <p className="giftLead">Una carta íntima sellada digitalmente: escríbela hoy y deja que se revele el día que tú decidas. Nadie puede leerla antes, ni siquiera quien la creó.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=love_letter_secret">Crear mi carta gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Elige tu nombre y la fecha de apertura.</li><li>Comparte el enlace con la persona que amas.</li><li>Esa persona deja su carta (máx. 200 caracteres, anónima si quiere).</li><li>La carta se abre en la fecha elegida.</li></ol>
    <h2>Ideal para</h2>
    <p>Parejas a distancia, aniversarios, pedidas sorpresa, reconciliaciones y amistades muy cercanas.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/valentines-day">San Valentín</Link> · <Link href="/gifts/time-capsule">Cápsula del tiempo</Link></p>
  </main>;
}
