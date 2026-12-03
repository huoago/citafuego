import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Libro de la amistad digital | CitaFuego Gifts',
  description: 'Crea un libro de recuerdos compartidos: tus amigos escriben sus memorias favoritas y se reúnen en un solo lugar. Gratis, sin registro.',
  path: '/gifts/friendship-book',
});

const faq=[
  ['¿Cuántas personas pueden escribir?','Todas las que quieras: comparte el enlace y cada persona puede dejar hasta 3 mensajes (máx. 200 caracteres cada uno).'],
  ['¿Se abren por fecha?','Tú eliges: todos juntos al instante o en una fecha especial.'],
  ['¿Es gratis?','Sí, 100% gratis y sin registro.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Libro de la amistad','item':absoluteUrl('/gifts/friendship-book')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function FriendshipBookPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">📖 CitaFuego Gifts · Amistad</p>
    <h1>Libro de la amistad digital</h1>
    <p className="giftLead">Un libro de recuerdos escrito por todos: cada amigo deja la memoria que más atesora y el libro se entrega como regalo colectivo.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=friendship_book">Crear libro gratis</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Crea el libro y comparte el enlace.</li><li>Cada amigo escribe su recuerdo favorito.</li><li>Entrega el libro en un cumpleaños, despedida o aniversario.</li></ol>
    <h2>Ideal para</h2>
    <p>Despedidas, cumpleaños de amigas, bodas, equipos de trabajo y grupos de estudio.</p>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/time-capsule">Cápsula del tiempo</Link> · <Link href="/gifts/birthday-surprise">Caja sorpresa</Link></p>
  </main>;
}
