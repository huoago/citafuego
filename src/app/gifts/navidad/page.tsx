import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Navidad 2026: Calendario de Adviento, Amigo Secreto y Regalos Gratis | CitaFuego',
  description: 'Navidad 2026 gratis y sin registro: calendario de Adviento con amigos, Amigo Secreto, sorteo de nombres, ruleta, tarjetas navideñas y muro de deseos.',
  path: '/gifts/navidad',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Navidad 2026','item':absoluteUrl('/gifts/navidad')}]};

const tools=[
  ['🎄','Calendario de Adviento','24 mensajes secretos, uno por día hasta Navidad.','/gifts/crear?tpl=advent_christmas_24'],
  ['🎁','Amigo Secreto','Sorteo secreto con exclusiones y lista de deseos.','/gifts/amigo-secreto'],
  ['🎲','Sorteador de nombres','Saca nombres al azar, sin repetir.','/gifts/sorteador-de-nombres'],
  ['🎡','Ruleta de nombres','Gira la ruleta y descubre el ganador.','/gifts/ruleta-de-nombres'],
  ['💌','Tarjetas navideñas','Crea y descarga tu tarjeta de Navidad.','/gifts/tarjetas-navidenas'],
  ['🎨','Estudio Canvas','Diseña un póster navideño y descárgalo en tu navegador.','/gifts/canvas'],
  ['📖','Álbum de recuerdos','Guarda fotos autorizadas y mensajes en un PDF.','/gifts/album'],
  ['✨','Muro de deseos','Todos dejan su deseo y se revela en Navidad.','/gifts/crear?tpl=new_year_wish_wall'],
  ['🛍️','Lista de deseos','Comparte qué regalo te gustaría recibir.','/gifts/amigo-secreto'],
  ['🧾','Presupuesto de regalos','Organiza tu intercambio con presupuesto.','/gifts/amigo-secreto'],
] as const;

export default function NavidadPage(){
  return <main className="legalPage">
    <GiftAdSlot slotKey="gifts-navidad" showVacancy={false}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">🎄 CitaFuego Gifts · Navidad 2026</p>
    <h1>Navidad 2026: Calendario de Adviento, Amigo Secreto y Regalos Gratis</h1>
    <p className="giftLead">Gratis. Sin registro. Sin descargar aplicaciones. Organiza toda tu Navidad en un solo lugar.</p>
    <div className="giftTemplateGrid">
      {tools.map(([emoji,name,desc,href])=><Link key={name} className="giftTemplateCard" href={href}><span className="giftTemplateEmoji">{emoji}</span><strong>{name}</strong><small>{desc}</small></Link>)}
    </div>
    <p><Link href="/gifts/temas">Explorar muestras de temas navideños</Link> · <Link href="/gifts/new-year-wishes">Muro de deseos de Año Nuevo</Link></p>
    <p><Link href="/gifts">Todos los regalos</Link> · <Link href="/events">Calendario de eventos</Link> · <Link href="/gifts/amigo-secreto">Amigo Secreto</Link></p>
  </main>;
}
