import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Publicidad en CitaFuego Gifts',
  description: 'Consulta los espacios para marcas en las herramientas gratuitas de intercambio de regalos, eventos y celebraciones.',
  path: '/gifts/publicidad',
});

export default function GiftAdvertising() {
  return <main className="legalPage">
    <p><Link href="/gifts">CitaFuego Gifts</Link></p>
    <h1>Publicidad en CitaFuego Gifts</h1>
    <p>Consulta los espacios para marcas en Amigo Secreto, sorteos, calendarios, ruletas, tarjetas y cajas sorpresa.</p>
    <p>Indica el nombre de tu marca, el sitio web que quieres promocionar y en qué herramientas te interesa aparecer. CitaFuego revisa las propuestas para estas herramientas familiares.</p>
    <p><Link className="ctaButton" href="/contacto">Consultar canales de contacto</Link></p>
  </main>;
}
