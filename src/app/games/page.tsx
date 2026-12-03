import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Juegos online gratis | CitaFuego Games', description: 'Juegos gratis y sin registro: tres en raya, memoria, piedra papel o tijera y más. Todo en tu navegador.', path: '/games' });

const GAMES = [
  ['⭕','Tres en raya','vs IA o 2 jugadores','/games/tres-en-raya'],
  ['🧠','Memoria','Encuentra los pares','/games/memoria'],
  ['✊','Piedra, papel o tijera','Juega contra la máquina','/games/piedra-papel-tijera'],
] as const;

export default function GamesHome(){return <main className="legalPage">
  <p className="eyebrow">🎮 CitaFuego Games · Gratis. Sin registro. Sin descargas.</p>
  <h1>Juegos online gratis</h1>
  <p className="giftLead">Juegos sencillos para pasar el rato, directamente en tu navegador. Sin anuncios ni descargas.</p>
  <div className="giftsToolGrid">{GAMES.map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
  <p className="giftHint">Próximamente: palabra del día, sudoku, adivina la bandera y más.</p>
</main>;}
