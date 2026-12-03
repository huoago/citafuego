import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { IChingToss } from '@/components/astro/eastern-tools';

export const metadata: Metadata = publicMetadata({ title: 'I Ching online: tres monedas | CitaFuego Astro', description: 'Consulta del I Ching (易经) con el método de las tres monedas: calcula la 本卦 y la 变卦. Entretenimiento cultural, gratis.', path: '/astro/iching' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">☰ CitaFuego Astro · Gratis. Sin registro.</p><h1>I Ching: tirada de tres monedas</h1><p>El método de las tres monedas calcula la 本卦 (hexagrama base) y la 变卦 (hexagrama de cambio).</p><IChingToss/></main>;}
