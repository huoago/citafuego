import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';

export const metadata = { ...privateMetadata, title: 'Música con IA · CitaFuego Gifts' };

export default function MusicStatusPage() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Música con IA</h1>
    <p>Encarga una canción original a partir de tu historia. La canción se revisa antes de entregarse en MP3.</p>
    <p><Link className="ctaButton" href="/shop/cancion-suno">Consultar disponibilidad</Link></p>
  </main>;
}
