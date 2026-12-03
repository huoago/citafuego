import { NextResponse } from 'next/server';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { GIFT_PRODUCTS, giftCheckoutEnabled } from '@/lib/gifts/catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getYapeConfiguration();
  const products = GIFT_PRODUCTS.map(({ sku, amountMinor }) => ({
    sku, amountPEN: amountMinor / 100, enabled: Boolean(config?.live && giftCheckoutEnabled(sku)),
  }));
  return NextResponse.json({
    channel: 'yape',
    configured: Boolean(config),
    environment: config?.live ? 'live' : (config ? 'test' : null),
    products,
    available: products.some((product) => product.enabled),
  }, { headers: { 'cache-control': 'no-store' } });
}
