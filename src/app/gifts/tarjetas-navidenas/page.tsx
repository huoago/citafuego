import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';
import { CardGenerator } from '@/components/gifts/card-generator';
import { GiftAdSlot, GIFT_AD_SLOTS } from '@/components/gifts/gift-ad-slot';

export const metadata: Metadata = publicMetadata({
  title: 'Tarjetas navideñas gratis | CitaFuego Gifts',
  description: 'Crea y descarga tarjetas de Navidad personalizadas: 20 plantillas originales, mensaje, foto, pegatinas y código QR. Gratis, sin registro.',
  path: '/gifts/tarjetas-navidenas',
});

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Regalos','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Tarjetas navideñas','item':absoluteUrl('/gifts/tarjetas-navidenas')}]};

export default function TarjetasPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">💌 CitaFuego Gifts · Sin registro</p>
    <h1>Tarjetas navideñas personalizadas</h1>
    <p>20 plantillas originales, mensaje a tu medida, foto opcional, pegatinas y código QR. Todo se genera en tu navegador: descarga PNG en 4:5, 9:16 (Story) o 1:1.</p>
    <GiftAdSlot slotKey={GIFT_AD_SLOTS.tarjetas} />
    <CardGenerator/>
  </main>;
}
