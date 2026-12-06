import { giftPriceOffers } from '@/lib/gifts/price-offers';
import Link from 'next/link';
import { PremiumPreview } from '@/components/gifts/premium-preview';
import { privateMetadata } from '@/lib/seo';
import '../creative.css';

export const metadata = { ...privateMetadata, title: 'Vista previa de temas · CitaFuego Gifts' };

export default async function ThemePreviewPage() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Vista previa de temas y regalos</h1>
    <p>Explora cinco estilos navideños y ejemplos de calendario, intercambio y álbum. Los nombres y mensajes de muestra son ficticios.</p>
    <PremiumPreview prices={await giftPriceOffers()}/>
    <p><Link href="/gifts/album">Crear un álbum con mis fotos y mensajes</Link> · <Link href="/gifts/navidad">Herramientas gratuitas de Navidad</Link></p>
  </main>;
}
