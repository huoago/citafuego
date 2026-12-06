import { NextResponse } from 'next/server';
import { getGiftCheckoutConfiguration } from '@/lib/gifts/sales';
import { giftPriceOffers } from '@/lib/gifts/price-offers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = await getGiftCheckoutConfiguration();
  const products = (await giftPriceOffers()).map(({ sku, amountMinor, sellable }) => ({
    sku, amountPEN: amountMinor / 100, enabled: Boolean(config?.live && sellable),
  }));
  return NextResponse.json({
    channel: 'yape',
    configured: Boolean(config),
    environment: config?.live ? 'live' : (config ? 'test' : null),
    products,
    available: products.some((product) => product.enabled),
  }, { headers: { 'cache-control': 'no-store' } });
}
