import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';
import { GiftAdSlot, GIFT_AD_SLOTS } from '@/components/gifts/gift-ad-slot';

export const metadata: Metadata = publicMetadata({
  title: 'Caja sorpresa de cumpleaños online | CitaFuego Gifts',
  description: 'Crea una caja sorpresa de cumpleaños: amigos y familiares dejan mensajes secretos que se abren el gran día. Gratis, sin registro, todo el año.',
  path: '/gifts/cumpleanos',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Caja sorpresa de cumpleaños','item':absoluteUrl('/gifts/cumpleanos')}]};

export default function CumpleanosPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">🎂 CitaFuego Gifts · Cumpleaños</p>
    <h1>Caja sorpresa de cumpleaños</h1>
    <p className="giftLead">Disponible todo el año: crea la caja, comparte el enlace y deja que todos escriban mensajes secretos. Se abren el día del cumpleaños (o cuando tú decidas).</p>
    <GiftAdSlot slotKey={GIFT_AD_SLOTS.cumpleanos} />
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=birthday_surprise_box">Crear caja sorpresa gratis</Link><Link className="ghostButton" href="/gifts/crear?tpl=birthday_countdown_7">Cuenta regresiva (7 días)</Link></div>
    <h2>Cómo funciona</h2>
    <ol><li>Elige el nombre y la fecha de apertura.</li><li>Comparte el enlace.</li><li>Cada persona deja su mensaje (máx. 200 caracteres, anónimo opcional).</li><li>La caja se abre con animación en la fecha elegida.</li></ol>
    <p><Link href="/gifts/tarjetas-navidenas">Tarjetas navideñas</Link> · <Link href="/gifts/amigo-secreto">Amigo Secreto</Link> · <Link href="/gifts">Todos los regalos</Link></p>
  </main>;
}
