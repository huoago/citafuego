import type {Metadata} from 'next';
import {LiquidHome} from '@/components/liquid-home/liquid-home';
import {publicMetadata} from '@/lib/seo';
import '../immersive-fonts.css';
import '../liquid-home-chrome.css';
import '../brand-utilities.css';

export const metadata:Metadata=publicMetadata({
  title:'Tu vida, tus reglas | CitaFuego',
  description:'Sigue la transformación de la llama y explora los perfiles, la astrología y las herramientas de CitaFuego.',
  path:'/marca',
});
export default function BrandPage(){
  return <main data-liquid-home><LiquidHome/></main>;
}
