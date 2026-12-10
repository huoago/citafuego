import Link from 'next/link';
import type {Metadata} from 'next';
import {FlameStudio,StudioCallToAction} from '@/components/robot-studio/studio-home';
import {publicMetadata} from '@/lib/seo';
import '../immersive-fonts.css';
import '../liquid-home-chrome.css';
import '../brand-utilities.css';

export const metadata:Metadata=publicMetadata({
  title:'Estudio de CitaFuego',
  description:'Recorre el estudio virtual, personaliza tu dragón 3D y prueba las herramientas y editores de CitaFuego.',
  path:'/estudio',
});

export default function StudioPage(){
  return <main data-liquid-home data-studio-home>
    <FlameStudio/>
    <StudioCallToAction/>
    <footer className="editorialFooter">
      <nav className="cf:flex cf:flex-wrap cf:gap-4" aria-label="Más experiencias">
        <Link href="/marca">Presentación de la marca</Link>
        <Link href="/experiencias">Exposiciones interactivas</Link>
      </nav>
    </footer>
  </main>;
}
