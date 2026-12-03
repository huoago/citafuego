import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { CompatibilityTool } from '@/components/astro/compat-tool';

export const metadata: Metadata = publicMetadata({ title: 'Compatibilidad de signos gratis | CitaFuego Astro', description: 'Calcula la compatibilidad de signos occidentales y del zodíaco chino por elementos y grupos tradicionales. Entretenimiento cultural.', path: '/astro/compatibilidad-de-signos' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">💫 CitaFuego Astro · Gratis. Sin registro.</p><h1>Compatibilidad de signos</h1><p>Compatibilidad tradicional por elementos (occidental) y grupos armoniosos (chino).</p><CompatibilityTool/></main>;}
