import 'server-only';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import { createServiceClient } from '@/lib/supabase/service';
import { createClient } from '@/lib/supabase/server';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';

export async function getShopCheckoutConfiguration() {
  const payment = getYapeConfiguration();
  const minimumMinor = Number(process.env.CITAFUEGO_SHOP_MINIMUM_PEN_MINOR);
  if (process.env.CITAFUEGO_SHOP_CHECKOUT_ENABLED !== 'true' || !payment ||
      !Number.isSafeInteger(minimumMinor) || minimumMinor <= 0) return null;
  const selected = (process.env.CITAFUEGO_SHOP_SALE_SKUS ?? '').split(',').map(sku=>sku.trim()).filter(hasShopGenerator);
  if (!selected.length) return null;
  let service: ReturnType<typeof createServiceClient>;
  try { service = createServiceClient(); } catch { return null; }
  const catalog = await service.from('gift_products').select('id,price_minor_pen')
    .in('id', selected).in('kind', ['doc','download']).eq('active',true).gt('price_minor_pen',0)
    .then(({data,error}) => error ? [] : data ?? []);
  const allowed = await Promise.all(catalog.map(async ({id,price_minor_pen}) => {
    const product = SHOP_PRODUCTS.find((item) => item.sku === id);
    const offer = isStudioMedia(id) ? await studioMediaOffer(id) : product?.priceMinor;
    return offer === price_minor_pen ? id as string : null;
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
