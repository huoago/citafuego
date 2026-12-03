import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Lista de deseos para regalos | CitaFuego Gifts',
  description: 'Comparte tu lista de deseos con tu Amigo Secreto: lo que te gusta, lo que no, tus colores favoritos y notas. Privada y gratis.',
  path: '/gifts/lista-de-deseos',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Lista de deseos','item':absoluteUrl('/gifts/lista-de-deseos')}]};

export default function ListaDeseosPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">🛍️ CitaFuego Gifts · Deseos</p>
    <h1>Lista de deseos para regalos</h1>
    <p className="giftLead">Dile a tu Amigo Secreto qué te gusta, qué no, tus colores favoritos y cualquier nota útil. Tu lista solo la ve la persona que te regala.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/amigo-secreto">Crear un Amigo Secreto</Link><Link className="ghostButton" href="/gifts">Todos los regalos</Link></div>
    <h2>Qué incluye</h2>
    <ul><li>Lo que me gusta y lo que no me gusta.</li><li>Mis colores e intereses favoritos.</li><li>Notas personales y enlaces de productos.</li><li>Privacidad: solo la ve tu amigo secreto.</li></ul>
    <p><Link href="/gifts/amigo-secreto">Amigo Secreto</Link> · <Link href="/gifts/cumpleanos">Caja sorpresa</Link></p>
  </main>;
}
