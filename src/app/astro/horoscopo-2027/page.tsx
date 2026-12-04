import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { Horoscope2027 } from '@/components/astro/horoscope-2027';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo 2027 gratis | CitaFuego Astro', description: 'Tu tema anual 2027 por signo zodiacal. Entretenimiento y autorreflexión, gratis y sin registro.', path: '/astro/horoscopo-2027' });

export default function Page() {
  return <AstroToolPage title={{es:"Horóscopo 2027",en:"2027 horoscope",pt:"Horóscopo 2027",zh:"2027 年星座年度指南"}}
    description="Consulta doce temas mensuales o calcula el retorno solar con tus datos de nacimiento.">
    <Horoscope2027/>
  </AstroToolPage>;
}
