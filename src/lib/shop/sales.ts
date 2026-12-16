import { liveOfferApproved } from '@/lib/shop/release';
import 'server-only';
import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getDigitalPrices } from './prices-server';
import { createClient } from '@/lib/supabase/server';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';

export async function getShopCheckoutConfiguration() {
  if (shopFreeAccess) return null;
  const payment = getYapeConfiguration();
  const minimumMinor = Number(process.env.CITAFUEGO_SHOP_MINIMUM_PEN_MINOR);
  if (process.env.CITAFUEGO_SHOP_CHECKOUT_ENABLED !== 'true' || !payment ||
      !Number.isSafeInteger(minimumMinor) || minimumMinor <= 0) return null;
  const selected = (process.env.CITAFUEGO_SHOP_SALE_SKUS ?? '').split(',').map(sku=>sku.trim()).filter(sku=>isLaunchSku(sku)&&hasShopGenerator(sku));
  if (!selected.length) return null;
  const prices=await getDigitalPrices();
  const allowed=await Promise.all(selected.map(async sku=>{
    const price=prices[sku];
    if(!price?.active || price.amountMinor<=0) return null;
    if(payment.live && !liveOfferApproved('yape', sku, price.amountMinor)) return null;
    return !isStudioMedia(sku) || await studioMediaOffer(sku)!==null ? sku : null;
  }));
  const saleSkus = new Set(allowed.filter((sku): sku is string => sku !== null));
  if (!saleSkus.size) return null;
  if (payment.live) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_operator_profile');
    if (error || !data || typeof data !== 'object' || (data as { published?: boolean }).published !== true) return null;
  }
  return { payment, minimumMinor, saleSkus };
}
