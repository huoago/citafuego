import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { CityDirectoryPage } from '@/components/showcase/city-directory-page';

export const dynamic='force-dynamic';

export const metadata:Metadata=publicMetadata({
  title:'Perfiles personales en Arequipa — CitaFuego',
  description:'Descubre perfiles personales públicos en Arequipa: fotos, intereses y estilos de vida. Crea tu página personal gratis.',
  path:'/arequipa',
});

export default function ArequipaPage(){return <CityDirectoryPage slug="arequipa"/>;}
