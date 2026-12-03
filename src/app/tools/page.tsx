import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Herramientas online gratis | CitaFuego Tools', description: 'Herramientas online gratuitas, sin registro y sin descargas: QR, equipos aleatorios, calculadoras, sorteos, invitaciones y más.', path: '/tools' });

const TOOLS = [
  ['🔳','Generador de QR','QR estático en tu navegador','/tools/generador-qr','popular'],
  ['👥','Generador de equipos','Reparte nombres en grupos al azar','/tools/generador-de-equipos','popular'],
  ['🎂','Calculadora de edad','Tu edad exacta al instante','/tools/calculadora-de-edad',null],
  ['💞','Calculadora de aniversario','Días juntos y próximo aniversario','/tools/calculadora-de-aniversario',null],
  ['🎁','Amigo Secreto','Sorteo secreto de regalos','/gifts/amigo-secreto','popular'],
  ['🎲','Sorteador de nombres','Saca nombres al azar','/gifts/sorteador-de-nombres','popular'],
  ['🎡','Ruleta de nombres','Gira y elige un ganador','/gifts/ruleta-de-nombres',null],
  ['💌','Tarjetas navideñas','20 plantillas de tarjetas','/gifts/tarjetas-navidenas',null],
  ['🎄','Calendario de Adviento','24 mensajes secretos','/gifts/crear',null],
  ['🎂','Caja de cumpleaños','Mensajes secretos que se abren el gran día','/gifts/cumpleanos',null],
] as const;

export default function ToolsHome(){
  const popular = TOOLS.filter((t) => t[4] === 'popular');
  return <main className="legalPage">
    <p className="eyebrow">🛠️ CitaFuego Tools · Gratis. Sin registro. Sin descargas.</p>
    <h1>Herramientas online gratis</h1>
    <p className="giftLead">Herramientas útiles para fiestas, regalos y el día a día. Todo gratis, sin crear cuenta y sin descargar aplicaciones.</p>
    <section className="giftsToolMatrix">
      <h2>Populares</h2>
      <div className="giftsToolGrid">{popular.map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
      <h2>Todas las herramientas</h2>
      <div className="giftsToolGrid">{TOOLS.map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
    </section>
    <p className="giftHint">La lista &ldquo;Populares&rdquo; es una selección editorial (aún no hay datos reales de uso).</p>
    <p><Link href="/astro">CitaFuego Astro</Link> · <Link href="/gifts">CitaFuego Gifts</Link></p>
  </main>;
}
