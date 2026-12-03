import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';

export const metadata = { ...privateMetadata, title: 'Música con IA · CitaFuego Gifts' };

export default function MusicStatusPage() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Música con IA</h1>
    <p>El generador de música con Suno aún no está disponible. La generación para clientes requiere validar la autorización comercial y los costes.</p>
    <p><Link className="ctaButton" href="/gifts/canvas">Abrir el Estudio Canvas</Link></p>
  </main>;
}
