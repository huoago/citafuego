import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { AgeCalculator } from '@/components/tools/life-calculators';

export const metadata: Metadata = publicMetadata({ title: 'Calculadora de edad | CitaFuego Tools', description: 'Calcula tu edad exacta y cuántos días faltan para tu próximo cumpleaños. Gratis, sin registro y en tu navegador.', path: '/tools/calculadora-de-edad' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🎂 CitaFuego Tools · Gratis. Sin registro.</p><h1>Calculadora de edad</h1><p>Calcula tu edad exacta a partir de tu fecha de nacimiento.</p><AgeCalculator/></main>;}
