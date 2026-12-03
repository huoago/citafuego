import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { GrowthPanel } from '@/components/gifts/growth-panel';
import { SorteadorTool } from '@/components/gifts/sorteador-tool';

export const metadata: Metadata = publicMetadata({
  title: 'Sorteador de nombres online gratis | CitaFuego Gifts',
  description: 'Sortea nombres al azar sin registrarte: pega la lista, saca uno o varios, sin repetir, con historial y deshacer. Gratis.',
  path: '/gifts/sorteador-de-nombres',
});

export default function SorteadorPage(){
  return <main className="legalPage">
    <p className="eyebrow">🎲 CitaFuego Gifts · Sin registro</p>
    <h1>Sorteador de nombres</h1>
    <p>Sorteo aleatorio con <strong>Web Crypto</strong> (aleatoriedad real), sin repetir, con historial, deshacer y pantalla completa. Todo ocurre en tu navegador: no guardamos tu lista.</p>
    <SorteadorTool/>
    <GrowthPanel tool="sorteador-de-nombres"/>
  </main>;
}
