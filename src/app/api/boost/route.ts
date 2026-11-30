import { NextResponse } from 'next/server';

const headers = { 'cache-control': 'no-store' };

/**
 * The legacy 30-minute Boost action is retired. The commercial product is
 * BOOST_7D and is only activated by a verified PayPal capture.
 */
export async function POST() {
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
