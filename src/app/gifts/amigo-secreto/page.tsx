import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { SantaCreateFlow } from '@/components/gifts/santa/santa-create-flow';
import { GiftAdSlot, GIFT_AD_SLOTS } from '@/components/gifts/gift-ad-slot';
import { InteriorIntro } from '@/components/public/interior-intro';

export const metadata: Metadata = publicMetadata({
  title: 'Amigo Secreto online gratis | CitaFuego Gifts',
  description: 'Organiza tu Amigo Secreto sin registro: sorteo secreto automático, lista de deseos, exclusiones y resultados privados. Gratis y por WhatsApp.',
  path: '/gifts/amigo-secreto',
});

export default function AmigoSecretoPage(){
  return <main className="legalPage">
    <InteriorIntro theme="gifts" title="Amigo Secreto online" description="Organiza un sorteo de regalos con exclusiones y resultados privados." back={{href:'/gifts',label:'Regalos'}}/>
    <GiftAdSlot slotKey={GIFT_AD_SLOTS.amigoSecreto} />
    <SantaCreateFlow/>
    <h2>Cómo funciona</h2>
    <ol><li>Crea el evento con nombre y presupuesto.</li><li>Pega los nombres y comparte el enlace.</li><li>Realiza el sorteo secreto.</li><li>Cada persona entra con su código y descubre a quién regalar.</li></ol>
  </main>;
}
