import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { Horoscope2027 } from '@/components/astro/horoscope-2027';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo 2027 gratis | CitaFuego Astro', description: 'Tu tema anual 2027 por signo zodiacal. Entretenimiento y autorreflexión, gratis y sin registro.', path: '/astro/horoscopo-2027' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🌟 CitaFuego Astro · Gratis. Sin registro.</p><h1>Horóscopo 2027</h1><p>Un tema anual de reflexión para tu signo en 2027. Entretenimiento, no predicción científica.</p><Horoscope2027/></main>;}
