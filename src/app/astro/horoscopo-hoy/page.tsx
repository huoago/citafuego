import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { HoroscopeToday } from '@/components/astro/astro-tools';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo de hoy gratis | CitaFuego Astro', description: 'Descubre tu signo zodiacal y un mensaje de reflexión diario. Entretenimiento cultural, no predicción científica.', path: '/astro/horoscopo-hoy' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🌙 CitaFuego Astro · Gratis. Sin registro.</p><h1>Horóscopo de hoy</h1><p>Descubre tu signo zodiacal y un mensaje de autorreflexión para hoy.</p><HoroscopeToday/></main>;}
