import Link from 'next/link';
import { AstroToolPage } from '@/components/astro/tool-page';
import { SkyView } from '@/components/astro/sky-view';
import { publicMetadata } from '@/lib/seo';

const title = 'Calendario astronómico';
const description = 'Consulta las fases lunares, equinoccios, solsticios y eclipses de 1901 a 2099, con horas en tu zona horaria.';
export const metadata = publicMetadata({ title, description, path:'/astro/cielo' });

export default function SkyPage() {
  return <AstroToolPage title={{es:title,en:'Astronomical calendar',pt:'Calendário astronômico',zh:'天文观测日历'}} description={description}>
    <SkyView/>
    <p className="astroNote"><Link href="/astro/metodos">Referencias y convenciones</Link></p>
  </AstroToolPage>;
}
