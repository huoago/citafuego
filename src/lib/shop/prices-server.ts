import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { SHOP_PRODUCTS } from './catalog';
import { GIFT_PRODUCTS } from '@/lib/gifts/catalog';
import type { DigitalPrices } from './prices';

const knownSKUs=[...new Set([...SHOP_PRODUCTS,...GIFT_PRODUCTS].map(({sku})=>sku))];
const priceSchema=z.record(z.string(),z.object({baseMinor:z.number().int(),amountMinor:z.number().int(),active:z.boolean()}));

export const getDigitalPrices=cache(async ():Promise<DigitalPrices>=>{
  try {
    const db=await createClient();
    const result=await db.rpc('get_digital_prices',{p_skus:knownSKUs});
    return result.error ? {} : priceSchema.parse(result.data);
  } catch { return {}; }
});
