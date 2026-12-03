import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { RandomGenerators } from '@/components/tools/random-generators';

export const metadata: Metadata = publicMetadata({ title: 'Moneda, dados y números aleatorios | CitaFuego Tools', description: 'Lanza una moneda, tira dados (D4 a D20), genera números y mezcla un orden al azar. Gratis, sin registro y con Web Crypto.', path: '/tools/aleatorio' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🎲 CitaFuego Tools · Gratis. Sin registro.</p><h1>Moneda, dados y números aleatorios</h1><p>Lanza monedas, tira dados, genera números y mezcla un orden. Solo para juegos y decisiones normales.</p><RandomGenerators/></main>;}
