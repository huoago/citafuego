import { AstroToolPage } from '@/components/astro/tool-page';
import { CulturalReportTool } from '@/components/astro/cultural-report-tool';
import { publicMetadata } from '@/lib/seo';

const title = 'Sinastría de dos cartas';
const description = 'Calcula los aspectos entre ambas cartas con fecha y hora de nacimiento y compara las posiciones de diez cuerpos.';
export const metadata = publicMetadata({ title, description, path:'/astro/sinastria' });

export default function Page() {
  return <AstroToolPage title={{es:title,en:'Synastry of two birth charts',pt:'Sinastria de dois mapas',zh:'双人合盘'}} description={description}>
    <CulturalReportTool product="ASTRO_COUPLE_REPORT"/>
  </AstroToolPage>;
}
