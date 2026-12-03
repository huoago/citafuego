import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { Numerology } from '@/components/astro/astro-tools';

export const metadata: Metadata = publicMetadata({ title: 'Numerología gratis: número de vida | CitaFuego Astro', description: 'Calcula tu número de vida y del nombre con la reducción numerológica tradicional. Entretenimiento cultural.', path: '/astro/numerologia' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🔢 CitaFuego Astro · Gratis. Sin registro.</p><h1>Numerología: número de vida</h1><p>Calcula tu número de vida y del nombre. Entretenimiento cultural y de autoconocimiento.</p><Numerology/></main>;}
