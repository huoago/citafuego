import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';

export const metadata = { ...privateMetadata, title: 'Video con IA · CitaFuego Gifts' };

export default function VideoStatusPage() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Video con IA</h1>
    <p>Video vertical de cinco segundos. Describe la escena y descarga tu edición desde tu orden cuando esté lista.</p>
    <p><Link className="ctaButton" href="/shop/video-seedance">Consultar disponibilidad</Link></p>
  </main>;
}
