import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { LoveLetter } from '@/components/apps/love-letter';

export const metadata: Metadata = publicMetadata({ title: 'Cartas de amor online gratis | CitaFuego Apps', description: 'Escribe una carta de amor personalizada y descárgala en PNG o PDF. Gratis, sin registro y en tu navegador.', path: '/apps/carta-de-amor' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">💌 CitaFuego Apps · Gratis. Sin registro.</p><h1>Carta de amor</h1><p>Escribe tu carta con tus propias palabras, elige un fondo y descárgala en PNG o PDF.</p><LoveLetter/></main>;}
