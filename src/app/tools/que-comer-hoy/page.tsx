import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { LunchPicker } from '@/components/tools/party-tools';

export const metadata: Metadata = publicMetadata({ title: '¿Qué comemos hoy? Selector de comida | CitaFuego Tools', description: 'Elige al azar qué comer con tus opciones favoritas. Gratis, sin registro y aleatorio con Web Crypto.', path: '/tools/que-comer-hoy' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🍽️ CitaFuego Tools · Gratis. Sin registro.</p><h1>¿Qué comemos hoy?</h1><p>Añade tus opciones y deja que el azar decida. Solo una sugerencia; la decisión final es tuya.</p><LunchPicker/></main>;}
