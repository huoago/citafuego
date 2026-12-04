'use client';

import { useState } from 'react';
import { SiteText } from '@/components/site-language';
import type { AstroProduct } from '@/lib/astro/report-catalog';
import { downloadAstroReport } from './report-pdf';

const copy = { es:'Descargar ejemplo PDF', en:'Download example PDF', pt:'Baixar exemplo em PDF', zh:'下载 PDF 样例' };

export function AstrologicalSample({ product }: { product: AstroProduct }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function download() {
    setBusy(true);
    setError(false);
    try {
      const { sampleReport } = await import('@/lib/astro/sample-report');
      const { report, wheel } = sampleReport(product);
      await downloadAstroReport(report.title, `EJEMPLO · ${report.subtitle}`, report.sections, `ejemplo-${report.slug}`, { wheel });
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <>
    <button type="button" className="ghostButton" disabled={busy} onClick={download}><SiteText copy={copy}/></button>
    {error && <p className="astroError" role="alert">No se pudo generar el ejemplo PDF.</p>}
  </>;
}
