import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { RuletaTool } from '@/components/gifts/ruleta-tool';
import { GiftAdSlot, GIFT_AD_SLOTS } from '@/components/gifts/gift-ad-slot';

export const metadata: Metadata = publicMetadata({
  title: 'Ruleta de nombres online gratis | CitaFuego Gifts',
  description: 'Gira la ruleta para elegir un nombre al azar: resultado real calculado antes de la animación, sin repetición y con historial. Gratis.',
  path: '/gifts/ruleta-de-nombres',
});

export default function RuletaPage(){
  return <main className="legalPage">
    <p className="eyebrow">🎡 CitaFuego Gifts · Sin registro</p>
    <h1>Ruleta de nombres</h1>
    <p>El resultado se calcula con aleatoriedad real <strong>antes</strong> de la animación; la ruleta solo lo muestra. Sin repetir, con sonido opcional.</p>
    <GiftAdSlot slotKey={GIFT_AD_SLOTS.ruleta} />
    <RuletaTool/>
  </main>;
}
