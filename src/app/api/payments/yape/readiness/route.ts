import { NextResponse } from 'next/server';
import { isModuleEnabled } from '@/lib/features/modules';
import { getYapeConfiguration, yapePriceMinor } from '@/lib/mercado-pago/yape';
import { getSupabaseServerSecret } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getYapeConfiguration();
  const available = Boolean(config && getSupabaseServerSecret() && await isModuleEnabled('PAID_BOOST_ENABLED'));
  return NextResponse.json({
    channel: 'yape',
    configured: Boolean(config),
    pricePEN: yapePriceMinor / 100,
    available,
    environment: config ? (config.live ? 'live' : 'test') : null,
  }, { headers: { 'cache-control': 'no-store' } });
}
