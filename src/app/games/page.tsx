import { InterfaceTile } from '@/components/interface/tile';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Juegos online gratis | CitaFuego Games', description: 'Juegos gratis y sin registro: tres en raya, memoria, piedra papel o tijera y más. Todo en tu navegador.', path: '/games' });

const GAMES = [
  ['game','Tres en raya','vs IA o 2 jugadores','/games/tres-en-raya'],
  ['album','Memoria','Encuentra los pares','/games/memoria'],
  ['shuffle','Piedra, papel o tijera','Juega contra la máquina','/games/piedra-papel-tijera'],
] as const;

export default function GamesHome(){return <main className="legalPage">
  <p className="eyebrow">🎮 CitaFuego Games · Gratis. Sin registro. Sin descargas.</p>
  <h1>Juegos online gratis</h1>
  <p className="giftLead">Juegos sencillos para pasar el rato, directamente en tu navegador. Sin anuncios ni descargas.</p>
  <div className="interfaceTiles">{GAMES.map(([e,n,d,h])=><InterfaceTile key={h} href={h} icon={e} name={n} description={d}/>)}</div>
</main>;}
