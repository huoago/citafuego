import { shopFreeAccess, freeAccessLabel } from '@/lib/features/free-access';
import { SiteText } from '@/components/site-language';
import { formatPEN } from '@/lib/shop/catalog';
import type { DigitalQuote } from '@/lib/shop/prices';

export function PriceLabel({offer,base,free=shopFreeAccess}: {offer?:DigitalQuote; base:number; free?:boolean}) {
  if (free) return <strong><SiteText copy={freeAccessLabel}/></strong>;
  const price=offer?.amountMinor ?? base;
  return <span className="digitalPrice">
    {offer && offer.baseMinor>price && <del aria-label={'Precio habitual '+formatPEN(offer.baseMinor)}>{formatPEN(offer.baseMinor)}</del>}
    <strong>{formatPEN(price)}</strong>
  </span>;
}
