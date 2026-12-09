import { freeAccess } from '@/lib/features/free-access';
import { NextResponse } from 'next/server';
import { getGiftCheckoutConfiguration } from '@/lib/gifts/sales';
import { formatGiftPrice } from '@/lib/gifts/catalog';
import { giftPriceOffers } from '@/lib/gifts/price-offers';

export const dynamic = 'force-dynamic';

// Public checkout config for the client: MP public key + open SKUs (no secrets).
export async function GET() {
  const config = freeAccess ? null : await getGiftCheckoutConfiguration();
  const products = (await giftPriceOffers()).map((p) => ({
    sku: p.sku,
    name: p.name,
    amountMinor: p.amountMinor,
    amountLabel: formatGiftPrice(p.amountMinor),
    enabled: Boolean(config?.live && p.sellable),
  }));
  return NextResponse.json({
    free: freeAccess, configured: Boolean(config),
    environment: config?.live ? 'live' : config ? 'test' : null,
    publicKey: config?.publicKey ?? null,
    products,
  }, { headers: { 'cache-control': 'no-store' } });
}
