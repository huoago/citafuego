import type { ReactNode } from 'react';
import { SiteText } from '@/components/site-language';
import { astrologyEntertainment } from '@/lib/astro/disclosures';

export default function AstrologyLayout({ children }: { children: ReactNode }) {
  return <>
    {children}
    <p className="legalPage astroNote"><SiteText copy={astrologyEntertainment}/></p>
  </>;
}
