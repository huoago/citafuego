import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import { getShopCheckoutConfiguration } from '@/lib/shop/sales';

export const dynamic = 'force-dynamic';
export async function GET() {
  const config = freeAccess ? null : await getShopCheckoutConfiguration();
  return Response.json({
    free: freeAccess, configured: Boolean(config),
    publicKey: config?.payment.publicKey ?? null, minimumMinor: config?.minimumMinor ?? null,
    saleSkus: config ? [...config.saleSkus] : [],
  }, { headers: { 'Cache-Control': 'no-store' } });
}
