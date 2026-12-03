import { NextResponse } from 'next/server';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { giftYapeProductAmount } from '@/lib/mercado-pago/yape-gifts';

export const dynamic = 'force-dynamic';

const SKUS = ['GIFT_THEME_PREMIUM', 'GIFT_CALENDAR_GOLD', 'GIFT_SECRET_SANTA_PREMIUM', 'GIFT_MEMORY_BOOK_HD'] as const;

export async function GET() {
  const config = getYapeConfiguration();
  const products = SKUS.map((sku) => {
    const amount = giftYapeProductAmount(sku);
    return { sku, amountPEN: amount ? amount / 100 : null, enabled: false }; // enabled stays false until real delivery test accepted
  });
  return NextResponse.json({
    channel: 'yape',
    configured: Boolean(config),
    environment: config?.live ? 'live' : (config ? 'test' : null),
    products,
    available: false, // no SKU is enabled for purchase until a real delivery test is accepted
  }, { headers: { 'cache-control': 'no-store' } });
}
