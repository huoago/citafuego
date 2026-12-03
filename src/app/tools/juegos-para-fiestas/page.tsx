import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Juegos para fiestas online gratis | CitaFuego Tools', description: 'Juegos de fiesta gratis y sin registro: verdad o reto, sorteador, ruleta, equipos, qué comer, amigo secreto y más.', path: '/tools/juegos-para-fiestas' });

const GAMES = [
  ['🎲','Verdad o reto','80 verdades y 80 retos','/tools/verdad-o-reto'],
  ['🎁','Amigo Secreto','Sorteo secreto de regalos','/gifts/amigo-secreto'],
  ['🎲','Sorteador de nombres','Saca nombres al azar','/gifts/sorteador-de-nombres'],
  ['🎡','Ruleta de nombres','Gira y elige un ganador','/gifts/ruleta-de-nombres'],
  ['👥','Generador de equipos','Reparte en grupos al azar','/tools/generador-de-equipos'],
  ['🍽️','¿Qué comemos?','Elige al azar qué comer','/tools/que-comer-hoy'],
  ['🤝','Test de amistad','¿Cuánto se conocen?','/tools/test-de-amistad'],
  ['🎲','Moneda y dados','Moneda, D4–D20, números','/tools/aleatorio'],
] as const;

export default function Page(){return <main className="legalPage">
  <p className="eyebrow">🎉 CitaFuego Tools · Gratis. Sin registro.</p>
  <h1>Juegos para fiestas</h1>
  <p className="giftLead">Juegos para animar reuniones, cumpleaños y juntas de amigos. Todos gratis y en tu navegador.</p>
  <div className="giftsToolGrid">{GAMES.map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
  <p className="giftHint">Próximamente: bingo, rompecabezas y más juegos de grupo.</p>
</main>;}
