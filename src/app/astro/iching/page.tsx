import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { IChingToss } from '@/components/astro/eastern-tools';

export const metadata: Metadata = publicMetadata({ title: 'I Ching online: tres monedas | CitaFuego Astro', description: 'Consulta del I Ching (易经) con el método de las tres monedas: calcula la 本卦 y la 变卦. Entretenimiento cultural, gratis.', path: '/astro/iching' });

export default function Page() {
  return <AstroToolPage title={{es:"I Ching: tirada de tres monedas",en:"I Ching",pt:"I Ching",zh:"易经六十四卦"}}
    description="Calcula el hexagrama principal y resultante y consulta los 64 hexagramas en orden del rey Wen.">
    <IChingToss/>
  </AstroToolPage>;
}
