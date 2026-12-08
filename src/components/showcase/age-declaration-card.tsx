'use client';

import { useId, useRef } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { SiteText } from '@/components/site-language';
import { ageDeclarationCopy as copy } from '@/lib/age-declaration-copy';

export function AgeDeclarationCard({ returnPath = '/explorar' }: { returnPath?: string }) {
  const title = useId();
  const destination = useRef<HTMLInputElement>(null);
  return <section className="directoryEmpty" aria-labelledby={title} data-age-declaration>
    <InterfaceIcon name="shield"/>
    <h2 id={title}><SiteText copy={copy.title}/></h2>
    <p><SiteText copy={copy.message}/></p>
    <form action="/api/access/age" method="post" className="marketingActions" onSubmit={() => {
      if (destination.current) destination.current.value = window.location.pathname + window.location.search;
    }}>
      <input type="hidden" name="next" ref={destination} defaultValue={returnPath}/>
      <button className="ctaButton" name="choice" value="adult" type="submit"><SiteText copy={copy.yes}/></button>
      <button className="ghostButton" name="choice" value="decline" type="submit"><SiteText copy={copy.no}/></button>
    </form>
  </section>;
}
