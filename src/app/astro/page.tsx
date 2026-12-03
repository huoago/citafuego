import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo, Tarot, Astrología China y Numerología gratis | CitaFuego Astro', description: 'Horóscopo de hoy, tarot del amor, zodíaco chino, numerología y compatibilidad de signos. Entretenimiento cultural gratis y sin registro.', path: '/astro' });

const TOOLS = [
  ['🌙','Horóscopo de hoy','Tu signo y mensaje diario','/astro/horoscopo-hoy'],
  ['🃏','Tarot del amor','Tirada de 3 cartas (78 cartas)','/astro/tarot-del-amor'],
  ['💫','Compatibilidad de signos','Occidental y chino','/astro/compatibilidad-de-signos'],
  ['🐉','Horóscopo chino','Descubre tu signo del zodíaco chino','/astro/horoscopo-chino'],
  ['🔢','Numerología','Número de vida y del nombre','/astro/numerologia'],
] as const;

export default function AstroHome(){
  return <main className="legalPage">
    <p className="eyebrow">✨ CitaFuego Astro · Gratis. Sin registro.</p>
    <h1>Horóscopo, Tarot, Astrología China y Numerología</h1>
    <p className="giftLead">Contenido de tradición cultural, entretenimiento y autoconocimiento. Nada de predicciones científicas ni miedo: solo curiosidad y reflexión.</p>
    <div className="giftsToolGrid">{TOOLS.map(([e,n,d,h])=><Link key={h} className="giftsToolCard" href={h}><span>{e}</span><strong>{n}</strong><small>{d}</small></Link>)}</div>
    <h2>Próximamente</h2>
    <p>BaZi (八字), I Ching (易经), Yin y Yang, los cinco elementos, Feng Shui, calendario lunar y los 24 términos solares.</p>
    <p><Link href="/tools">CitaFuego Tools</Link> · <Link href="/gifts">CitaFuego Gifts</Link></p>
  </main>;
}
