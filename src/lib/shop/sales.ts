import 'server-only';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { createClient } from '@/lib/supabase/server';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';

export async function getShopCheckoutConfiguration() {
  const payment = getYapeConfiguration();
  const minimumMinor = Number(process.env.CITAFUEGO_SHOP_MINIMUM_PEN_MINOR);
  const selected = (process.env.CITAFUEGO_SHOP_SALE_SKUS ?? '').split(',').map(sku=>sku.trim()).filter(hasShopGenerator);
  const allowed = await Promise.all(selected.map(async (sku) => (!isStudioMedia(sku) || await studioMediaOffer(sku) !== null) ? sku : null));
  const saleSkus = new Set(allowed.filter((sku): sku is string => sku !== null));
  if (process.env.CITAFUEGO_SHOP_CHECKOUT_ENABLED !== 'true' || !payment ||
      !Number.isSafeInteger(minimumMinor) || minimumMinor <= 0 || saleSkus.size===0) return null;
  if (payment.live) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_operator_profile');
    if (error || !data || typeof data !== 'object' || (data as { published?: boolean }).published !== true) return null;
  }
  return { payment, minimumMinor, saleSkus };
}
