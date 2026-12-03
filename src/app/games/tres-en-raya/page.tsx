import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { TicTacToe } from '@/components/games/games';

export const metadata: Metadata = publicMetadata({ title: 'Tres en raya online gratis | CitaFuego Games', description: 'Juega tres en raya contra la IA o con un amigo. Gratis, sin registro y en tu navegador.', path: '/games/tres-en-raya' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">⭕ CitaFuego Games · Gratis.</p><h1>Tres en raya</h1><p>Juega contra una IA que nunca pierde, o contra un amigo en el mismo dispositivo.</p><TicTacToe/></main>;}
