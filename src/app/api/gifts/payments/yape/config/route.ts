import { NextResponse } from 'next/server';
import { getGiftCheckoutConfiguration } from '@/lib/gifts/sales';
import { GIFT_PRODUCTS, giftCheckoutEnabled, formatGiftPrice } from '@/lib/gifts/catalog';

export const dynamic = 'force-dynamic';

// Public checkout config for the client: MP public key + open SKUs (no secrets).
export async function GET() {
  const config = await getGiftCheckoutConfiguration();
  const products = GIFT_PRODUCTS.map((p) => ({
    sku: p.sku,
    name: p.name,
    amountMinor: p.amountMinor,
    amountLabel: formatGiftPrice(p.amountMinor),
    enabled: Boolean(config?.live && giftCheckoutEnabled(p.sku)),
  }));
  return NextResponse.json({
    configured: Boolean(config),
    environment: config?.live ? 'live' : config ? 'test' : null,
    publicKey: config?.publicKey ?? null,
    products,
  }, { headers: { 'cache-control': 'no-store' } });
}
