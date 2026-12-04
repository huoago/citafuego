import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { reconcileShopYapePayment } from '@/lib/mercado-pago/yape-shop';

export const dynamic = 'force-dynamic';

function verify(request: Request, paymentId: string, secret: string) {
  const requestId = request.headers.get('x-request-id');
  const parts = Object.fromEntries((request.headers.get('x-signature') ?? '').split(',').map((p) => p.trim().split('=', 2)));
  const timestamp = parts.ts ?? '';
  const supplied = parts.v1 ?? '';
  if (!requestId || !/^\d{10,16}$/.test(timestamp) || !/^[0-9a-f]{64}$/i.test(supplied)) return false;
  const manifest = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(supplied, 'hex'));
}

export async function POST(request: Request) {
  const config = getYapeConfiguration();
  if (!config) return NextResponse.json({ error: 'yape_not_configured' }, { status: 503 });
  const query = new URL(request.url).searchParams;
  const paymentId = query.get('data.id') ?? '';
  if (!/^\d{1,24}$/.test(paymentId) || !verify(request, paymentId, config.webhookSecret)) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 401 });
  }
  const topic = query.get('type');
  if (topic && topic !== 'payment') return NextResponse.json({ ok: true });
  try {
    await reconcileShopYapePayment(config, paymentId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'yape_reconciliation_failed' }, { status: 503 });
  }
}
