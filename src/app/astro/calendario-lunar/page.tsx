import Link from 'next/link';
import { LunarCalendar } from '@/components/astro/lunar-calendar';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Calendario lunar chino y los 24 términos solares | CitaFuego Astro',
  description: 'Convierte una fecha gregoriana al calendario lunar chino y consulta la fecha y hora de los 24 términos solares.',
  path: '/astro/calendario-lunar',
});

export default function LunarCalendarPage() {
  return <main className="legalPage astroPage">
    <Link className="astroBack" href="/astro">‹ Astrología y cultura oriental</Link>
    <h1>Calendario lunar chino</h1>
    <p className="giftLead">Convierte una fecha del calendario gregoriano y consulta los 24 términos solares <span lang="zh-Hans">二十四节气</span> del año.</p>
    <LunarCalendar />
  </main>;
}
