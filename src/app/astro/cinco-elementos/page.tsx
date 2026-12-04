import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { FiveElements } from '@/components/astro/eastern-tools';

export const metadata: Metadata = publicMetadata({ title: 'Cinco elementos chinos, Yin Yang y Bagua | CitaFuego Astro', description: 'Cinco elementos (五行), Yin y Yang (阴阳) y los ocho trigramas (八卦). Cultura tradicional gratuita, sin registro.', path: '/astro/cinco-elementos' });

export default function Page() {
  return <AstroToolPage title={{es:"Cinco elementos, Yin Yang y Bagua",en:"Five Elements, Yin and Yang, and Bagua",pt:"Cinco elementos, Yin Yang e Bagua",zh:"五行、阴阳与八卦"}}
    description="Explora las relaciones de generación y control, y compara los diagramas del Cielo Anterior y Posterior.">
    <FiveElements/>
  </AstroToolPage>;
}
