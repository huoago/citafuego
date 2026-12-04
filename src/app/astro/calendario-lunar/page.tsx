import { AstroToolPage } from '@/components/astro/tool-page';
import { LunarCalendar } from '@/components/astro/lunar-calendar';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Calendario lunar chino y los 24 términos solares | CitaFuego Astro',
  description: 'Convierte una fecha gregoriana al calendario lunar chino y consulta la fecha y hora de los 24 términos solares.',
  path: '/astro/calendario-lunar',
});

export default function LunarCalendarPage() {
  return <AstroToolPage title={{es:"Calendario lunar chino",en:"Chinese lunar calendar",pt:"Calendário lunar chinês",zh:"农历与二十四节气"}}
    description="Convierte fechas entre los calendarios gregoriano y lunar y consulta los 24 términos solares.">
    <LunarCalendar/>
  </AstroToolPage>;
}
