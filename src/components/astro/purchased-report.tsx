import type { AstroProduct } from '@/lib/astro/report-catalog';
import { BaziReport } from './bazi-report';
import { NatalReport } from './natal-report';
import { CulturalReportTool } from './cultural-report-tool';
import { IChingToss } from './eastern-tools';
import { LoveTarot } from './tarot-tool';

export function PurchasedAstroReport({ product, edition }: { product: AstroProduct; edition: string }) {
  switch (product) {
    case 'ASTRO_BAZI_REPORT': return <BaziReport edition={edition}/>;
    case 'ASTRO_BIRTH_CHART': return <NatalReport edition={edition}/>;
    case 'ASTRO_TAROT_REPORT': return <LoveTarot edition={edition}/>;
    case 'ASTRO_ICHING_BOOK': return <IChingToss edition={edition}/>;
    default: return <CulturalReportTool product={product} edition={edition}/>;
  }
}
