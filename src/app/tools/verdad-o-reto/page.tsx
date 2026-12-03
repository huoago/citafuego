import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { TruthOrDare } from '@/components/tools/party-tools';

export const metadata: Metadata = publicMetadata({ title: 'Verdad o reto online gratis | CitaFuego Tools', description: 'Juego de verdad o reto con preguntas aptas para toda la familia. Sin registro, aleatorio y gratis.', path: '/tools/verdad-o-reto' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🎲 CitaFuego Tools · Gratis. Sin registro.</p><h1>Verdad o reto</h1><p>Preguntas y retos aptos para toda la familia: sin retos peligrosos ni invasivos.</p><TruthOrDare/></main>;}
