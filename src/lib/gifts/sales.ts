import 'server-only';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { createClient } from '@/lib/supabase/server';

export async function getGiftCheckoutConfiguration() {
  const payment = getYapeConfiguration();
  if (!payment) return null;
  if (payment.live) {
    try {
      const { data, error } = await (await createClient()).rpc('get_public_operator_profile');
      if (error || !data || (data as {published?: boolean}).published !== true) return null;
    } catch { return null; }
  }
  return payment;
}
