import type { ReactNode } from 'react';
import { InteriorIntro } from '@/components/public/interior-intro';
import { astroBack } from '@/lib/astro/report-catalog';
import type { SiteTranslation } from '@/lib/site-language';

export function AstroToolPage({ title, description, children }: {
  title: string | SiteTranslation; description: string | SiteTranslation; children: ReactNode;
}) {
  return <main className="legalPage astroPage publicShowcase">
    <InteriorIntro title={title} description={description} back={{href:'/astro', label:astroBack}}/>
    {children}
  </main>;
}
