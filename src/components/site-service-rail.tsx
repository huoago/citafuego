'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { supportCopy } from '@/lib/public-support-copy';
import { sitePath } from '@/lib/site-language';

const pages = new Set(['/', '/gifts', '/astro', '/shop', '/events', '/contacto', '/help']);
const destinations = [
  { label: 'feedback', href: '/contacto#comentarios', icon: 'write' },
  { label: 'contact', href: '/contacto', icon: 'mail' },
  { label: 'help', href: '/help', icon: 'book' },
  { label: 'safety', href: '/safety', icon: 'heart' },
] as const;

export function SiteServiceRail() {
  const pathname = usePathname() ?? '/';
  const locale = useSiteLanguage();
  const mobile = useRef<HTMLDetailsElement>(null);
  if (!pages.has(sitePath(pathname).base)) return null;

  const title = supportCopy.title[locale];
  const links = destinations.map(({ label, href, icon }) => <Link key={label} href={href} prefetch={false}
    onClick={() => { if (mobile.current) mobile.current.open = false; }}>
    <InterfaceIcon name={icon}/><span>{supportCopy[label][locale]}</span>
  </Link>);

  return <aside className="siteServiceRail" aria-label={title} lang={locale === 'zh' ? 'zh-Hans' : locale} data-service-rail>
    <div className="siteServiceDesktop">
      <strong>{title}</strong>
      <nav aria-label={title}>{links}</nav>
    </div>
    <details className="siteServiceMobile" ref={mobile} onKeyDown={event => {
      if (event.key === 'Escape' && mobile.current?.open) {
        mobile.current.open = false;
        mobile.current.querySelector('summary')?.focus();
      }
    }}>
      <summary aria-label={title}><InterfaceIcon name="mail"/><span>{title}</span></summary>
      <nav aria-label={title}>{links}</nav>
    </details>
  </aside>;
}
