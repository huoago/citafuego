import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { AstroToolPage } from '@/components/astro/tool-page';
import { CulturalReportTool } from '@/components/astro/cultural-report-tool';

export const metadata: Metadata = publicMetadata({ title: 'Numerología gratis: número de vida | CitaFuego Astro', description: 'Calcula tu número de vida y del nombre con la reducción numerológica tradicional. Entretenimiento cultural.', path: '/astro/numerologia' });

export default function Page(){return <AstroToolPage title={{es:'Numerología',en:'Numerology',pt:'Numerologia',zh:'数字命理'}}
  description="Calcula el camino de vida, el año personal y los números del nombre con pasos de reducción visibles.">
  <CulturalReportTool product="ASTRO_NUMEROLOGY_REPORT"/>
</AstroToolPage>;}
