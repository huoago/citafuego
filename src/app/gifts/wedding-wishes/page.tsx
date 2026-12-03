import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Muro de deseos para bodas | CitaFuego Gifts',
  description: 'Crea un muro de deseos de boda: los invitados dejan sus mensajes antes de la boda y los novios los leen todos juntos. Gratis, sin registro.',
  path: '/gifts/wedding-wishes',
});

const faq=[
  ['¿Cuándo leen los novios los mensajes?','En la fecha que elijas: el día de la boda, la luna de miel o el primer aniversario.'],
  ['¿Los invitados necesitan cuenta?','No: solo abren el enlace y escriben su mensaje (máx. 200 caracteres).'],
  ['¿Es gratis?','Sí, 100% gratis y sin registro.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos digitales','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Muro de deseos para bodas','item':absoluteUrl('/gifts/wedding-wishes')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function WeddingWishesPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">💍 CitaFuego Gifts · Bodas</p>
    <h1>Muro de deseos para bodas</h1>
    <p className="giftLead">Reúne los buenos deseos de todos tus invitados en un solo lugar y entrégalos a los novios en el momento perfecto.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=new_year_wish_wall">Crear muro de deseos</Link><Link className="ghostButton" href="/gifts">Ver todos los regalos</Link></div>
    <h2>¿Cómo funciona?</h2>
    <ol><li>Crea el muro con los nombres de los novios.</li><li>Comparte el enlace en la invitación o el grupo de la boda.</li><li>Los invitados dejan sus deseos (anonimato opcional).</li><li>Los mensajes se revelan en la fecha elegida.</li></ol>
    <h2>Preguntas frecuentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/gifts/friendship-book">Libro de la amistad</Link> · <Link href="/events">Calendario de eventos</Link></p>
  </main>;
}
