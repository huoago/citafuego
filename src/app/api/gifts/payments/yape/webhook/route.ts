import { NextResponse } from 'next/server';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { reconcileGiftYapePayment, verifyGiftYapeNotification } from '@/lib/mercado-pago/yape-gifts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const config = getYapeConfiguration();
  if (!config) return NextResponse.json({ error: 'yape_not_configured' }, { status: 503 });
  const query = new URL(request.url).searchParams;
  const paymentId = query.get('data.id') ?? '';
  if (!/^\d{1,24}$/.test(paymentId) || !verifyGiftYapeNotification(request, paymentId, config.webhookSecret)) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 401 });
  }
  const topic = query.get('type');
  if (topic && topic !== 'payment') return NextResponse.json({ ok: true });
  try {
    await reconcileGiftYapePayment(config, paymentId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'yape_reconciliation_failed' }, { status: 503 });
  }
}
