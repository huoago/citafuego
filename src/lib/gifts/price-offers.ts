import 'server-only';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { GIFT_PRODUCTS, giftCheckoutEnabled } from './catalog';

export async function giftPriceOffers() {
  const prices=await getDigitalPrices();
  return GIFT_PRODUCTS.map(product=>{
    const price=prices[product.sku];
    return {...product, amountMinor:price?.amountMinor ?? product.amountMinor,
      baseMinor:price?.baseMinor ?? product.amountMinor, sellable:price?.active===true && giftCheckoutEnabled(product.sku)};
  });
}
