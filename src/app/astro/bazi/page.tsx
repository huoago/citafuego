import Link from 'next/link';
import { BaziReport } from '@/components/astro/bazi-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Calculadora BaZi y carta de cuatro pilares con PDF | CitaFuego Astro',
  description: 'Calcula los pilares de año, mes, día y hora. Explora el maestro del día y los cinco elementos, compara dos cartas y descarga tu informe BaZi.',
  path: '/astro/bazi',
});

export default function BaziPage() {
  return <main className="legalPage astroPage">
    <Link className="astroBack" href="/astro">‹ Astrología y cultura oriental</Link>
    <h1>Carta BaZi <span lang="zh-Hans">八字</span></h1>
    <p className="giftLead">Calcula tus pilares de nacimiento y explora los cinco elementos de la tradición china. Puedes consultar tu carta individual o comparar dos cartas.</p>
    <p className="astroNote">La fecha y hora se procesan en este navegador. Lectura de tradición cultural y reflexión personal.</p>
    <BaziReport />
  </main>;
}
