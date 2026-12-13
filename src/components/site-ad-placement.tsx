'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SiteText } from '@/components/site-language';
import { MerchantAdLink, MerchantAdView } from '@/components/analytics/merchant-ad-view';

const slots: Record<string, string> = {
  '/': 'home', '/shop': 'shop', '/astro': 'astro', '/gifts': 'gifts-hub',
  '/gifts/navidad': 'gifts-navidad', '/gifts/amigo-secreto': 'gifts-tool-amigo-secreto',
  '/gifts/christmas-advent-calendar': 'gifts-tool-adviento',
  '/gifts/tarjetas-navidenas': 'gifts-tool-tarjetas', '/gifts/cumpleanos': 'gifts-tool-cumpleanos',
};

type Ad = { title?: string; body?: string; label?: string; url?: string; image?: string; video?: string; slot: string };

export function SiteAdPlacement() {
  const path = usePathname().replace(/^\/(en|pt|zh)(?=\/|$)/, '') || '/';
  const privateWorkspace = path==='/tools/restaurar-fotos' || path==='/gifts/historia' || path.startsWith('/gifts/historia/');
  const slot = slots[path] ?? 'sitewide';
  const [current, setCurrent] = useState<{ slot: string; ad: Ad | null }>();
  useEffect(() => {
    if(privateWorkspace)return;
    const cancel = new AbortController();
    fetch('/api/ads/site?slot=' + slot, { signal: cancel.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!cancel.signal.aborted) setCurrent({ slot, ad: data?.ad ?? null }); })
      .catch(() => {});
    return () => cancel.abort();
  }, [slot,privateWorkspace]);
  if(privateWorkspace)return null;

  const ad = current?.slot === slot ? current.ad : null;
  return <aside className="siteAdPlacement" data-site-ad aria-label="Publicidad · Advertising">
    <small><SiteText copy={{ es: 'Publicidad', en: 'Advertising', pt: 'Publicidade', zh: '广告' }}/></small>
    {ad ? <><div>{ad.title && <strong>{ad.title}</strong>}{ad.body && <p>{ad.body}</p>}</div>
      {ad.url && ad.label && <MerchantAdLink slot={ad.slot} href={ad.url} label={ad.label + ' ↗'}/>}
      {(ad.video || ad.image) && <a href={ad.video || ad.image} target="_blank" rel="sponsored noopener noreferrer">
        <SiteText copy={{ es: 'Ver anuncio', en: 'View ad', pt: 'Ver anúncio', zh: '查看广告' }}/> ↗
      </a>}
      <MerchantAdView key={ad.slot} slot={ad.slot}/></>
      : <><strong><SiteText copy={{ es: 'Espacio para patrocinadores', en: 'Available sponsorship space', pt: 'Espaço para patrocinadores', zh: '广告位招募' }}/></strong>
        <Link href="/contacto"><SiteText copy={{ es: 'Consultar', en: 'Get in touch', pt: 'Entrar em contato', zh: '联系合作' }}/></Link></>}
  </aside>;
}
