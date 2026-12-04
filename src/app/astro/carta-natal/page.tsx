import { AstroToolPage } from '@/components/astro/tool-page';
import { NatalReport } from '@/components/astro/natal-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Carta natal occidental con ascendente y PDF | CitaFuego Astro',
  description: 'Calcula tu carta natal tropical con el Sol, la Luna y los planetas. Consulta tu ascendente, casas, aspectos y descarga tu informe.',
  path: '/astro/carta-natal',
});

export default function NatalPage() {
  return <AstroToolPage title={{es:"Carta natal occidental",en:"Western birth chart",pt:"Mapa natal ocidental",zh:"个人出生星盘"}}
    description="Visualiza el Sol, la Luna, los planetas, el ascendente, las casas y los aspectos para tu momento y lugar de nacimiento.">
    <NatalReport/>
  </AstroToolPage>;
}
