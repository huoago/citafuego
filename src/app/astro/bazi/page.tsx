import { AstroToolPage } from '@/components/astro/tool-page';
import { BaziReport } from '@/components/astro/bazi-report';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Calculadora BaZi y carta de cuatro pilares con PDF | CitaFuego Astro',
  description: 'Calcula los pilares de año, mes, día y hora. Explora el maestro del día y los cinco elementos, compara dos cartas y descarga tu informe BaZi.',
  path: '/astro/bazi',
});

export default function BaziPage() {
  return <AstroToolPage title={{es:"Carta BaZi",en:"BaZi Four Pillars",pt:"Quatro Pilares do BaZi",zh:"八字四柱"}}
    description="Calcula los cuatro pilares y explora los cinco elementos. Abre una carta individual o compara dos cartas.">
    <BaziReport/>
  </AstroToolPage>;
}
