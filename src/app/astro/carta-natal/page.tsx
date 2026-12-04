import Link from 'next/link';
import { NatalReport } from '@/components/astro/natal-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Carta natal occidental con ascendente y PDF | CitaFuego Astro',
  description: 'Calcula tu carta natal tropical con el Sol, la Luna y los planetas. Consulta tu ascendente, casas, aspectos y descarga tu informe.',
  path: '/astro/carta-natal',
});

export default function NatalPage() {
  return <main className="legalPage astroPage">
    <Link className="astroBack" href="/astro">‹ Astrología y cultura oriental</Link>
    <h1>Carta natal occidental</h1>
    <p className="giftLead">Visualiza la posición del Sol, la Luna y los planetas, el ascendente, las casas y los aspectos para tu momento y lugar de nacimiento.</p>
    <p className="astroNote">Los datos se procesan en tu navegador. Incluye una lectura simbólica y un informe PDF.</p>
    <NatalReport />
  </main>;
}
