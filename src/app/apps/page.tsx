import Link from 'next/link';
import { InterfaceTile } from '@/components/interface/tile';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Aplicaciones y herramientas gratis | CitaFuego Apps', description: 'Aplicaciones online gratuitas, sin registro y sin descargas: conversión de archivos, astrología, regalos y más.', path: '/apps' });

const APPS = [
  ['mail','Enlace de WhatsApp','Crea un enlace wa.me con mensaje','/apps/enlace-whatsapp','social'],
  ['star','Letras bonitas','Texto artístico y símbolos','/apps/letras-bonitas','social'],
  ['people','Generador de nicknames','Nicknames, nombres de bebé y mascota','/apps/nicknames','social'],
  ['file','Conversor de archivos','Imágenes, PDF y formatos de texto sin subir archivos','/tools','tools'],
  ['qr','Generador de QR','QR estático en tu navegador','/tools/generador-qr','tools'],
  ['people','Generador de equipos','Grupos al azar','/tools/generador-de-equipos','tools'],
  ['star','Horóscopo de hoy','Tu signo y mensaje diario','/astro/horoscopo-hoy','astro'],
  ['book','Tarot del amor','Tirada de 3 cartas','/astro/tarot-del-amor','astro'],
  ['shuffle','I Ching','Tirada de 3 monedas','/astro/iching','astro'],
  ['gift','Amigo Secreto','Sorteo secreto','/gifts/amigo-secreto','gifts'],
  ['calendar','Invitaciones digitales','Invitaciones en PNG','/tools/invitaciones-digitales','events'],
] as const;

const CATS = ['tools','astro','social','gifts','events'] as const;
const LABEL: Record<string,string> = { social:'Social', tools:'Herramientas', astro:'Astro', gifts:'Regalos', events:'Eventos' };

export default function AppsHome(){
  return <main className="legalPage">
    <p className="eyebrow">🛠️ CitaFuego Apps · Gratis. Sin registro. Sin descargas.</p>
    <h1>Aplicaciones y herramientas gratis</h1>
    <p className="giftLead">Convierte archivos en tu navegador y explora las aplicaciones de CitaFuego.</p>
    {CATS.map((c) => <section key={c} className="giftsToolMatrix">
      <h2>{LABEL[c]}</h2>
      <div className="interfaceTiles">{APPS.filter((a) => a[4] === c).map(([e,n,d,h])=><InterfaceTile key={h} href={h} icon={e} name={n} description={d}/>)}</div>
    </section>)}
    <p><Link href="/tools">Herramientas gratis</Link> · <Link href="/astro">Astro</Link> · <Link href="/gifts">Gifts</Link></p>
  </main>;
}
