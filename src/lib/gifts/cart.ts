import { GIFT_PRODUCTS } from './catalog.ts';

export function quoteGiftCart(skus: readonly string[]) {
  if (!skus.length || skus.length > GIFT_PRODUCTS.length || new Set(skus).size !== skus.length) return null;
  const items = GIFT_PRODUCTS.filter((product) => skus.includes(product.sku));
  if (items.length !== skus.length) return null;
  return {
    items,
    amountMinor: items.reduce((total, item) => total + item.amountMinor, 0),
    currency: 'PEN' as const,
    payable: false as const,
  };
}
