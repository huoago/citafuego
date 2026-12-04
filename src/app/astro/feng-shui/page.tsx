import { AstroToolPage } from '@/components/astro/tool-page';
import { CulturalReportTool } from '@/components/astro/cultural-report-tool';
import { publicMetadata } from '@/lib/seo';

const title = 'Brújula cultural de Feng Shui';
const description = 'Introduce el rumbo de tu brújula, identifica un sector Bagua y úsalo como punto de partida para observar tu espacio.';
export const metadata = publicMetadata({ title, description, path:'/astro/feng-shui' });

export default function Page() {
  return <AstroToolPage title={{es:title,en:'Feng Shui cultural compass',pt:'Bússola cultural de Feng Shui',zh:'家居八卦方位'}} description={description}>
    <CulturalReportTool product="ASTRO_FENG_SHUI_REPORT"/>
  </AstroToolPage>;
}
