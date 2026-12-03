import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { FiveElements } from '@/components/astro/eastern-tools';

export const metadata: Metadata = publicMetadata({ title: 'Cinco elementos chinos, Yin Yang y Bagua | CitaFuego Astro', description: 'Cinco elementos (五行), Yin y Yang (阴阳) y los ocho trigramas (八卦). Cultura tradicional gratuita, sin registro.', path: '/astro/cinco-elementos' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">☯ CitaFuego Astro · Gratis. Sin registro.</p><h1>Cinco elementos, Yin Yang y Bagua</h1><p>Los cinco elementos (五行), Yin y Yang (阴阳) y los ocho trigramas (八卦). Cultura tradicional.</p><FiveElements/></main>;}
