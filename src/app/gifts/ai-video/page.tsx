import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';

export const metadata = { ...privateMetadata, title: 'Video con IA · CitaFuego Gifts' };

export default function VideoStatusPage() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Video con IA</h1>
    <p>El generador de video con Seedance aún no está disponible. La generación para clientes requiere validar el acceso al modelo, el presupuesto y la entrega del video.</p>
    <p><Link className="ctaButton" href="/gifts/canvas">Abrir el Estudio Canvas</Link></p>
  </main>;
}
