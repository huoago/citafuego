import type { AstroProduct } from '@/lib/astro/report-catalog';
import { BaziReport } from './bazi-report';
import { NatalReport } from './natal-report';
import { CulturalReportTool } from './cultural-report-tool';
import { IChingToss } from './eastern-tools';
import { ZiWeiReport } from './zi-wei-report';
import { PhotoComparison } from './photo-comparison';
import { LoveTarot } from './tarot-tool';

export function PurchasedAstroReport({ product, order }: { product: AstroProduct; order?: string }) {
  switch (product) {
    case 'ASTRO_PALM_COMPARISON': return <PhotoComparison kind="palm" order={order}/>;
    case 'ASTRO_FACE_COMPARISON': return <PhotoComparison kind="face" order={order}/>;
    case 'ASTRO_BAZI_REPORT': return <BaziReport order={order}/>;
    case 'ASTRO_BIRTH_CHART': return <NatalReport order={order}/>;
    case 'ASTRO_TAROT_REPORT': return <LoveTarot order={order}/>;
    case 'ASTRO_ICHING_BOOK': return <IChingToss order={order}/>;
    case 'ASTRO_ZI_WEI_REPORT': return <ZiWeiReport order={order}/>;
    default: return <CulturalReportTool product={product} order={order}/>;
  }
}
