import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { MemoryGame } from '@/components/games/games';

export const metadata: Metadata = publicMetadata({ title: 'Juego de memoria online gratis | CitaFuego Games', description: 'Juego de memoria con emojis: encuentra los pares en el menor número de movimientos. Gratis y sin registro.', path: '/games/memoria' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">🧠 CitaFuego Games · Gratis.</p><h1>Juego de memoria</h1><p>Encuentra los 8 pares de emojis con el menor número de movimientos.</p><MemoryGame/></main>;}
