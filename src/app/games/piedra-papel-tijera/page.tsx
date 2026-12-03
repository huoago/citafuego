import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { RockPaperScissors } from '@/components/games/games';

export const metadata: Metadata = publicMetadata({ title: 'Piedra, papel o tijera online | CitaFuego Games', description: 'Juega piedra, papel o tijera contra la máquina. Gratis, sin registro.', path: '/games/piedra-papel-tijera' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">✊ CitaFuego Games · Gratis.</p><h1>Piedra, papel o tijera</h1><p>Juega contra la máquina y lleva la cuenta.</p><RockPaperScissors/></main>;}
