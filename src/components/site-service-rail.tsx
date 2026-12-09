'use client';

/* eslint-disable @next/next/no-html-link-for-pages */
import { usePathname } from 'next/navigation';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { supportCopy } from '@/lib/public-support-copy';
import { sitePath } from '@/lib/site-language';

const pages = new Set(['/', '/gifts', '/astro', '/shop', '/events', '/contacto', '/help', '/safety', '/explorar',
  '/gifts/crear', '/gifts/amigo-secreto', '/gifts/album', '/gifts/canvas', '/gifts/tarjetas-navidenas',
  '/gifts/christmas-advent-calendar', '/gifts/new-year-wishes', '/gifts/birthday-surprise', '/gifts/cumpleanos', '/gifts/temas']);
const destinations = [
  { label: 'feedback', href: '/contacto#comentarios', icon: 'write' },
  { label: 'contact', href: '/contacto', icon: 'mail' },
  { label: 'help', href: '/help', icon: 'book' },
  { label: 'safety', href: '/safety', icon: 'shield' },
] as const;

export function SiteServiceRail() {
  const { base } = sitePath(usePathname() ?? '/');
  const locale = useSiteLanguage();
  if (!pages.has(base) && !/^\/(astro|shop)\/[^/]+$/.test(base) && !/^\/tools(?:\/|$)/.test(base)) return null;

  const title = supportCopy.title[locale];
  return <aside className="siteServiceRail" aria-label={title} lang={locale === 'zh' ? 'zh-Hans' : locale} data-service-rail>
    <div className="siteServiceInner">
      <strong>{title}</strong>
      <nav aria-label={title}>
        {destinations.map(({ label, href, icon }) => <a key={label} href={href}>
          <InterfaceIcon name={icon}/><span>{supportCopy[label][locale]}</span>
        </a>)}
      </nav>
    </div>
  </aside>;
}
