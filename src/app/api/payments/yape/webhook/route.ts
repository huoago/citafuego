import { NextResponse } from 'next/server';
import { getYapeConfiguration, reconcileYapePayment, verifyYapeNotification } from '@/lib/mercado-pago/yape';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const config = getYapeConfiguration();
  if (!config) return NextResponse.json({ error: 'yape_not_configured' }, { status: 503 });

  const query = new URL(request.url).searchParams;
  const paymentId = query.get('data.id') ?? '';
  if (!/^\d{1,24}$/.test(paymentId) || !verifyYapeNotification(request, paymentId, config.webhookSecret)) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 401 });
  }
  const topic = query.get('type');
  if (topic && topic !== 'payment') return NextResponse.json({ ok: true });
  try {
    await reconcileYapePayment(config, paymentId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'yape_reconciliation_failed' }, { status: 503 });
  }
}
