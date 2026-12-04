import Link from 'next/link';
import { InterfaceTile } from '@/components/interface/tile';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo, Tarot, Astrología China y Numerología gratis | CitaFuego Astro', description: 'Horóscopo de hoy, tarot del amor, zodíaco chino, numerología y compatibilidad de signos. Entretenimiento cultural gratis y sin registro.', path: '/astro' });

const TOOLS = [
  ['star','Horóscopo de hoy','Tu signo y mensaje diario','/astro/horoscopo-hoy'],
  ['book','Tarot del amor','Tirada de 3 cartas (78 cartas)','/astro/tarot-del-amor'],
  ['heart','Compatibilidad de signos','Occidental y chino','/astro/compatibilidad-de-signos'],
  ['calendar','Horóscopo chino','Descubre tu signo del zodíaco chino','/astro/horoscopo-chino'],
  ['shuffle','Numerología','Número de vida y del nombre','/astro/numerologia'],
] as const;

export default function AstroHome(){
  return <main className="legalPage">
    <p className="eyebrow">✨ CitaFuego Astro · Gratis. Sin registro.</p>
    <h1>Horóscopo, Tarot, Astrología China y Numerología</h1>
    <p className="giftLead">Contenido de tradición cultural, entretenimiento y autoconocimiento. Nada de predicciones científicas ni miedo: solo curiosidad y reflexión.</p>
    <div className="interfaceTiles">{TOOLS.map(([e,n,d,h])=><InterfaceTile key={h} href={h} icon={e} name={n} description={d}/>)}</div>
    <h2>Próximamente</h2>
    <p>BaZi (八字), I Ching (易经), Yin y Yang, los cinco elementos, Feng Shui, calendario lunar y los 24 términos solares.</p>
    <p><Link href="/tools">CitaFuego Tools</Link> · <Link href="/gifts">CitaFuego Gifts</Link></p>
  </main>;
}
