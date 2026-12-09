import type {Metadata} from 'next';
import {ImmersiveHome} from '@/components/immersive/immersive-home';
import {publicMetadata} from '@/lib/seo';
import '../immersive-fonts.css';

export const metadata:Metadata=publicMetadata({
  title:'Exposiciones de astrología, productos y herramientas | CitaFuego',
  description:'Explora la rueda zodiacal, las tradiciones, las agendas, el convertidor y el estudio creativo.',
  path:'/experiencias',
});
export default function ExperiencesPage(){
  return <main className="publicShowcase" data-home-page>
    <h1 className="sr-only">Exposiciones interactivas de CitaFuego</h1>
    <ImmersiveHome/>
  </main>;
}
