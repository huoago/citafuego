import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { LoveTarot } from '@/components/astro/tarot-tool';

export const metadata: Metadata = publicMetadata({ title: 'Tarot del amor gratis: tirada de 3 cartas | CitaFuego Astro', description: 'Tirada de 3 cartas del amor con el mazo completo de 78 cartas. Entretenimiento y autorreflexión, gratis y sin registro.', path: '/astro/tarot-del-amor' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🃏 CitaFuego Astro · Gratis. Sin registro.</p><h1>Tarot del amor: tirada de 3 cartas</h1><p>Mazo completo de 78 cartas (22 arcanos mayores + 56 menores). Tirada de pasado, presente y consejo.</p><LoveTarot/></main>;}
