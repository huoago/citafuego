import { AstroToolPage } from '@/components/astro/tool-page';
import { CulturalReportTool } from '@/components/astro/cultural-report-tool';
import { publicMetadata } from '@/lib/seo';

const title = 'Cuaderno de autoexploración';
const description = 'Genera un plan de cuatro semanas con ejercicios y fechas de seguimiento a partir de la meta que elijas.';
export const metadata = publicMetadata({ title, description, path:'/astro/autoexploracion' });

export default function Page() {
  return <AstroToolPage title={{es:title,en:'Self-reflection workbook',pt:'Caderno de autoexploração',zh:'四周自我探索手册'}} description={description}>
    <CulturalReportTool product="ASTRO_SELF_DISCOVERY"/>
  </AstroToolPage>;
}
