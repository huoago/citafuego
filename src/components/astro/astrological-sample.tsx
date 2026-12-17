import { wholeSignExplanation, wholeSignLabel } from '@/lib/astro/disclosures';
import { SiteText } from '@/components/site-language';
import type { AstroProduct } from '@/lib/astro/report-catalog';
import { sampleReport } from '@/lib/astro/sample-report';
import { previewPaidReport } from '@/lib/astro/paid-report';

export function AstrologicalSample({product}: {product: AstroProduct}) {
  const example=previewPaidReport(sampleReport(product));
  return <details className="giftPanel">
    <summary><SiteText copy={{es:'Ver ejemplo parcial',en:'View sample excerpt',pt:'Ver trecho de exemplo',zh:'查看部分样例'}}/></summary>
    <p>{example.title}</p>
    {product==='ASTRO_BIRTH_CHART' && <div data-whole-sign>
      <strong><SiteText copy={wholeSignLabel}/></strong>
      <p><SiteText copy={wholeSignExplanation}/></p>
    </div>}
    {example.sections.map(section=><article key={section.title}><h3>{section.title}</h3>
      {section.lines.map(line=><p key={line}>{line}</p>)}
    </article>)}
  </details>;
}
