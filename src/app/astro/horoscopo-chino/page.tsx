import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { AstroToolPage } from '@/components/astro/tool-page';
import { CulturalReportTool } from '@/components/astro/cultural-report-tool';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo chino: qué signo soy | CitaFuego Astro', description: 'Descubre tu signo del zodíaco chino por año de nacimiento. Entretenimiento cultural, gratis y sin registro.', path: '/astro/horoscopo-chino' });

export default function Page(){return <AstroToolPage title={{es:'Zodíaco chino',en:'Chinese zodiac',pt:'Zodíaco chinês',zh:'中国生肖'}}
  description="Calcula el animal, el elemento y la polaridad por fecha de nacimiento usando el Año Nuevo Lunar como límite.">
  <CulturalReportTool product="ASTRO_CHINESE_ZODIAC"/>
</AstroToolPage>;}
