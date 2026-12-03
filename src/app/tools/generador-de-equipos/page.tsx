import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { GroupGenerator } from '@/components/tools/group-generator';

export const metadata: Metadata = publicMetadata({ title: 'Generador de equipos aleatorios | CitaFuego Tools', description: 'Forma equipos al azar gratis y sin registro: por número de grupos o personas por grupo, con aleatoriedad Web Crypto.', path: '/tools/generador-de-equipos' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">👥 CitaFuego Tools · Gratis. Sin registro. Sin descargas.</p><h1>Generador de equipos aleatorios</h1><p>Pega los nombres y repártelos en equipos de forma justa y aleatoria.</p><GroupGenerator/></main>;}
