import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { CityDirectoryPage } from '@/components/showcase/city-directory-page';

export const dynamic='force-dynamic';

export const metadata:Metadata=publicMetadata({
  title:'Perfiles personales en Cusco — CitaFuego',
  description:'Descubre perfiles personales públicos en Cusco: fotos, intereses y estilos de vida. Crea tu página personal gratis.',
  path:'/cusco',
});

export default function CuscoPage(){return <CityDirectoryPage slug="cusco"/>;}
