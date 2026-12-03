import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { ChineseZodiacLookup } from '@/components/astro/astro-tools';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo chino: qué signo soy | CitaFuego Astro', description: 'Descubre tu signo del zodíaco chino por año de nacimiento. Entretenimiento cultural, gratis y sin registro.', path: '/astro/horoscopo-chino' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🐉 CitaFuego Astro · Gratis. Sin registro.</p><h1>Horóscopo chino: qué signo soy</h1><p>Descubre tu animal del zodíaco chino por tu año de nacimiento.</p><ChineseZodiacLookup/></main>;}
