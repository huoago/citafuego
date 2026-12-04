import Link from 'next/link';
import { ZiWeiReport } from '@/components/astro/zi-wei-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Carta Zi Wei Dou Shu y doce palacios | CitaFuego Astro',
  description: 'Calcula la carta Zi Wei Dou Shu desde tu fecha y hora de nacimiento, explora sus doce palacios y descarga tu informe cultural.',
  path: '/astro/zi-wei',
});

export default function ZiWeiPage() {
  return <main className="legalPage astroPage">
    <Link className="astroBack" href="/astro">‹ Astrología y cultura oriental</Link>
    <h1>Zi Wei Dou Shu <span lang="zh-Hans">紫微斗数</span></h1>
    <p className="giftLead">Consulta los doce palacios y las estrellas mayores de esta carta tradicional china. Puedes guardar el resultado como informe PDF.</p>
    <p className="astroNote">Los datos de nacimiento se procesan en tu navegador.</p>
    <ZiWeiReport />
  </main>;
}
