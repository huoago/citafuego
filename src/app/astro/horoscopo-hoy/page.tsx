import { AstroToolPage } from '@/components/astro/tool-page';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { HoroscopeToday } from '@/components/astro/astro-tools';

export const metadata: Metadata = publicMetadata({ title: 'Horóscopo de hoy gratis | CitaFuego Astro', description: 'Descubre tu signo zodiacal y un mensaje de reflexión diario. Entretenimiento cultural, no predicción científica.', path: '/astro/horoscopo-hoy' });

export default function Page() {
  return <AstroToolPage title={{es:"Horóscopo de hoy",en:"Daily horoscope",pt:"Horóscopo de hoje",zh:"今日星座指南"}}
    description="Explora el signo solar y una pregunta de reflexión para el día, con una referencia a la fase lunar.">
    <HoroscopeToday/>
  </AstroToolPage>;
}
