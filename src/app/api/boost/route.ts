import { getAuthenticatedUserId } from '@/lib/auth/server';
import { freeAccess } from '@/lib/features/free-access';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

const headers = { 'cache-control': 'no-store' };

/**
 * The legacy 30-minute Boost action is retired. The commercial product is
 * BOOST_7D and is only activated by a verified PayPal capture.
 */
export async function POST() {
  if (freeAccess) {
    if (!await getAuthenticatedUserId()) return NextResponse.json({ reason: 'not_authenticated' }, { status: 401, headers });
    const result = await (await createClient()).rpc('claim_free_profile_boost');
    if (result.error) return NextResponse.json({ reason: 'unavailable' }, { status: 503, headers });
    return NextResponse.json(result.data, { status: result.data?.ok ? 200 : 409, headers });
  }
  return NextResponse.json({
    error: 'boost_product_retired',
    message: 'El producto anterior de 30 minutos fue reemplazado por Impulso de perfil – 7 días.',
    product: 'BOOST_7D',
    href: '/boost',
  }, { status: 410, headers });
}

export async function GET() {
  return NextResponse.json({ product: 'BOOST_7D', durationHours: 168, href: '/boost' }, { headers });
}
