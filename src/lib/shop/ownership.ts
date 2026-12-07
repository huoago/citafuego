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
  return z.array(editionRow).parse(result.data).map(({ id, sku }) => ({ id,sku,number:editionNumber('S',id) }));
}

export async function readShopOrder(service: ReturnType<typeof createServiceClient>, order: string, session: string) {
  const {data,error} = await service.rpc('shop_get_order_status', {p_order:order,p_session:session});
  if (error) throw error;
  return z.object({status:z.string(),entitlements:z.array(z.string())}).nullable().parse(data);
}

export async function findPurchasedEditionRecord(service: ReturnType<typeof createServiceClient>, order: string, session: string, sku: string) {
  const receipt = await readShopOrder(service,order,session);
  if (receipt?.status !== 'captured' || !receipt.entitlements.includes(sku)) return null;
  return (await listShopEditions(service,order,[sku]))[0] ?? null;
}

export async function findPurchasedEdition(service: ReturnType<typeof createServiceClient>, order: string, session: string, sku: string) {
  return (await findPurchasedEditionRecord(service,order,session,sku))?.number ?? null;
}
