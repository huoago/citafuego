import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Cápsula del tiempo digital online | CitaFuego Gifts',
  description: 'Sella mensajes hoy y ábrelos en una fecha futura: una cápsula del tiempo digital gratis, sin registro, para aniversarios y recuerdos.',
  path: '/gifts/time-capsule',
});

const faq=[
  ['¿Cuánto tiempo puedo sellar los mensajes?','Elige la fecha de apertura que quieras (hasta un año vista al crear). Los mensajes permanecen sellados hasta entonces.'],
  ['¿Se pueden abrir antes?','No. La verificación ocurre en el servidor: nadie puede leer el contenido antes de la fecha, ni siquiera tú.'],
  ['¿Es gratis?','Sí, completamente gratis y sin registro.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Cápsula del tiempo','item':absoluteUrl('/gifts/time-capsule')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function TimeCapsulePage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🌌 CitaFuego Gifts · Recuerdos</p>
    <h1>Cápsula del tiempo digital</h1>
    <p className="giftLead">Escribe mensajes hoy, séllalos y ábrelos en una fecha futura: un aniversario, una graduación o el próximo año nuevo. Un recuerdo colectivo que viaja en el tiempo.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=time_capsule_2027">Crear cápsula gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Elige el nombre de la cápsula y su fecha de apertura.</li><li>Comparte el enlace con las personas que quieras.</li><li>Cada uno deja su mensaje para el futuro (máx. 200 caracteres).</li><li>Todo se revela junto en la fecha sellada.</li></ol>
    <h2>Ideal para</h2>
    <p>Grupos de amigos que se mudan, familias, equipos de trabajo, bodas (cápsula de aniversario) y mensajes a tu yo futuro.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/love-letters">Cartas secretas</Link> · <Link href="/gifts/friendship-book">Libro de la amistad</Link></p>
  </main>;
}
