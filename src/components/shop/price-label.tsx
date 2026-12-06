import { formatPEN } from '@/lib/shop/catalog';
import type { DigitalQuote } from '@/lib/shop/prices';

export function PriceLabel({offer,base}: {offer?:DigitalQuote; base:number}) {
  const price=offer?.amountMinor ?? base;
  return <span className="digitalPrice">
    {offer && offer.baseMinor>price && <del aria-label={'Precio habitual '+formatPEN(offer.baseMinor)}>{formatPEN(offer.baseMinor)}</del>}
    <strong>{formatPEN(price)}</strong>
  </span>;
}
