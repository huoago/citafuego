import Link from 'next/link';
import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { CompatibilityTool } from '@/components/astro/compat-tool';

export const metadata: Metadata = publicMetadata({ title: 'Compatibilidad de signos gratis | CitaFuego Astro', description: 'Calcula la compatibilidad de signos occidentales y del zodíaco chino por elementos y grupos tradicionales. Entretenimiento cultural.', path: '/astro/compatibilidad-de-signos' });

export default function Page() {
  return <AstroToolPage title={{es:"Compatibilidad de signos",en:"Zodiac compatibility",pt:"Compatibilidade de signos",zh:"星座与生肖配对"}}
    description="Compara los elementos de los signos occidentales y las asociaciones culturales del zodíaco chino.">
    <CompatibilityTool/>
    <p><Link href="/astro/sinastria">Calcular una sinastría por fecha y hora</Link></p>
  </AstroToolPage>;
}
