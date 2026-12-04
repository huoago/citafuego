import { AstroToolPage } from '@/components/astro/tool-page';
import { ZiWeiReport } from '@/components/astro/zi-wei-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Carta Zi Wei Dou Shu y doce palacios | CitaFuego Astro',
  description: 'Calcula la carta Zi Wei Dou Shu desde tu fecha y hora de nacimiento, explora sus doce palacios y descarga tu informe cultural.',
  path: '/astro/zi-wei',
});

export default function ZiWeiPage() {
  return <AstroToolPage title={{es:"Zi Wei Dou Shu",en:"Zi Wei Dou Shu",pt:"Zi Wei Dou Shu",zh:"紫微斗数"}}
    description="Consulta los doce palacios y estrellas mayores de la carta tradicional china y descarga tu informe.">
    <ZiWeiReport/>
  </AstroToolPage>;
}
