import 'server-only';

import { z } from 'zod';
import { editionNumber } from './edition-number';
import type { createServiceClient } from '@/lib/supabase/service';

const editionRow = z.object({ id: z.string().uuid(), sku: z.string() });

export async function listShopEditions(
  service: ReturnType<typeof createServiceClient>, orderId: string, authorizedSkus: string[],
) {
  if (!authorizedSkus.length) return [];
  const result = await service.from('shop_entitlements').select('id,sku')
    .eq('order_id', orderId).eq('status', 'active').in('sku', authorizedSkus);
  if (result.error) throw result.error;
  return z.array(editionRow).parse(result.data).map(({ id, sku }) => ({ sku, number: editionNumber('S', id) }));
}
