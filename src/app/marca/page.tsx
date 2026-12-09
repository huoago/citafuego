import {LiquidHome} from '@/components/liquid-home/liquid-home';
import {publicMetadata} from '@/lib/seo';
import type {Metadata} from 'next';
import '../immersive-fonts.css';
import '../liquid-home-chrome.css';
import '../brand-utilities.css';

export const metadata:Metadata=publicMetadata({
  title:'CitaFuego | Tu vida, tus reglas',
  description:'Conoce el universo de productos digitales, regalos, astrología y herramientas creativas de CitaFuego.',
  path:'/marca',
});
export default function MarcaPage(){
  return <main data-liquid-home><LiquidHome standalone/></main>;
}
