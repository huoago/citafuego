import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Aplicaciones y herramientas gratis | CitaFuego Apps', description: 'Aplicaciones online gratuitas, sin registro y sin descargas: herramientas, juegos, astrología, regalos y más.', path: '/apps' });

const APPS = [
  ['💬','Enlace de WhatsApp','Crea un enlace wa.me con mensaje','/apps/enlace-whatsapp','social'],
  ['✨','Letras bonitas','Texto artístico y símbolos','/apps/letras-bonitas','social'],
  ['😎','Generador de nicknames','Nicknames, nombres de bebé y mascota','/apps/nicknames','social'],
  ['🔳','Generador de QR','QR estático en tu navegador','/tools/generador-qr','tools'],
  ['👥','Generador de equipos','Grupos al azar','/tools/generador-de-equipos','tools'],
  ['🎲','Verdad o reto','80 verdades y 80 retos','/tools/verdad-o-reto','games'],
  ['🤝','Test de amistad','¿Cuánto se conocen?','/tools/test-de-amistad','social'],
  ['🌙','Horóscopo de hoy','Tu signo y mensaje diario','/astro/horoscopo-hoy','astro'],
  ['🃏','Tarot del amor','Tirada de 3 cartas','/astro/tarot-del-amor','astro'],
  ['☰','I Ching','Tirada de 3 monedas','/astro/iching','astro'],
  ['🎁','Amigo Secreto','Sorteo secreto','/gifts/amigo-secreto','gifts'],
  ['💌','Invitaciones digitales','Invitaciones en PNG','/tools/invitaciones-digitales','events'],
] as const;

const CATS = ['social','tools','games','astro','gifts','events'] as const;
const LABEL: Record<string,string> = { social:'Social', tools:'Herramientas', games:'Juegos', astro:'Astro', gifts:'Regalos', events:'Eventos' };

export default function AppsHome(){
  return <main className="legalPage">
    <p className="eyebrow">🛠️ CitaFuego Apps · Gratis. Sin registro. Sin descargas.</p>
    <h1>Aplicaciones y herramientas gratis</h1>
    <p className="giftLead">Todas las aplicaciones de CitaFuego en un solo lugar. La lista &ldquo;Populares&rdquo; es selección editorial (aún no hay datos reales de uso).</p>
    {CATS.map((c) => <section key={c} className="giftsToolMatrix">
      <h2>{LABEL[c]}</h2>
      <div className="giftsToolGrid">{APPS.filter((a) => a[4] === c).map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
    </section>)}
    <p><Link href="/tools">Free Tools</Link> · <Link href="/astro">Astro</Link> · <Link href="/gifts">Gifts</Link></p>
  </main>;
}
