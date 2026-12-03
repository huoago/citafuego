import { NextResponse } from 'next/server';
import { captureInternalOrder, finalizePaypalCapture, requireServiceRole } from '@/lib/commercial/payments';
import { extractRelatedOrderId, getPaypalOrder, verifyPaypalWebhook, PaypalError } from '@/lib/paypal/client';

export const dynamic = 'force-dynamic';

type Json = Record<string, unknown>;

function captureAmount(resource: Json) {
  const amount = resource.amount as { currency_code?: string; value?: string } | undefined;
  return {
    minor: Math.round(Number(amount?.value ?? 0) * 100),
    currency: String(amount?.currency_code ?? ''),
  };
}

export async function POST(request: Request) {
  let service: ReturnType<typeof requireServiceRole>;
  try {
    service = requireServiceRole();
  } catch {
    return NextResponse.json({ error: 'service_role_not_configured' }, { status: 503 });
  }

  const rawBody = await request.text();
  let verification: Awaited<ReturnType<typeof verifyPaypalWebhook>>;
  try {
    verification = await verifyPaypalWebhook({ headers: request.headers, rawBody });
  } catch (error) {
    const status = error instanceof PaypalError ? error.status : 400;
    return NextResponse.json({ error: 'webhook_verification_failed' }, { status });
  }

  if (!verification.verified) return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });

  const event = verification.event;
  const eventId = String(event.id ?? '');
  const eventType = String(event.event_type ?? '');
  const resource = (event.resource ?? {}) as Json;
  const providerOrderId = eventType === 'CHECKOUT.ORDER.APPROVED' ? String(resource.id ?? '') : extractRelatedOrderId(resource);
  if (!eventId || !eventType) return NextResponse.json({ error: 'invalid_event' }, { status: 400 });

  const { data: inserted, error: insertError } = await service
    .from('webhook_events')
    .insert({
      provider: 'paypal',
      event_id: eventId,
      event_type: eventType,
      provider_order_id: providerOrderId,
      signature_verified: true,
      status: 'received',
      payload: {
        eventType,
        resourceType: resource.resource_type ?? null,
        resourceId: resource.id ?? null,
        providerOrderId,
        captureStatus: resource.status ?? null,
      },
      last_error: null,
    })
    .select('id,status')
    .maybeSingle();

  let storedEvent = inserted;
  if (insertError) {
    if (insertError.code !== '23505') return NextResponse.json({ error: 'webhook_store_failed' }, { status: 500 });
    const { data: existing } = await service
      .from('webhook_events')
      .select('id,status')
      .eq('provider', 'paypal')
      .eq('event_id', eventId)
      .maybeSingle();
    if (existing?.status === 'processed') return NextResponse.json({ ok: true, duplicate: true });
    storedEvent = existing;
  }
  if (!storedEvent) return NextResponse.json({ error: 'webhook_store_failed' }, { status: 500 });

  try {
    let outcome = 'ignored';
    if ((eventType === 'PAYMENT.CAPTURE.COMPLETED' || eventType === 'CHECKOUT.ORDER.APPROVED') && providerOrderId) {
      const { data: order, error } = await service
        .from('payment_orders')
        .select('id,user_id,product_id,provider,provider_order_id,amount_minor,currency,status')
        .eq('provider', 'paypal').eq('provider_order_id', providerOrderId)
        .maybeSingle();
      if (error) throw error;
      if (!order) throw new Error('provider_order_not_bound');
      if (!['refunded', 'chargeback'].includes(order.status)) {
        if (eventType === 'CHECKOUT.ORDER.APPROVED') {
          await captureInternalOrder(order);
        } else {
          await finalizePaypalCapture(order, await getPaypalOrder(providerOrderId));
        }
        outcome = 'entitlement_processed';
      }
    } else if (eventType === 'PAYMENT.CAPTURE.REFUNDED' || eventType === 'PAYMENT.CAPTURE.REVERSED') {
      const related = (resource.supplementary_data as { related_ids?: { capture_id?: string; order_id?: string } } | undefined)?.related_ids;
      const captureId = typeof related?.capture_id === 'string' ? related.capture_id : null;
      let orderId: string | null = null;
      if (related?.order_id) {
        const { data: order, error } = await service.from('payment_orders').select('id')
          .eq('provider', 'paypal').eq('provider_order_id', related.order_id).maybeSingle();
        if (error) throw error;
        orderId = order?.id ?? null;
      }
      if (!orderId && captureId) {
        const { data: tx } = await service
          .from('payment_transactions')
          .select('order_id')
          .eq('provider', 'paypal')
          .eq('provider_transaction_id', captureId)
          .maybeSingle();
        orderId = tx?.order_id ?? null;
      }
      if (orderId) {
        const { data: order } = await service
          .from('payment_orders')
          .select('id')
          .eq('id', orderId)
          .maybeSingle();
        if (order) {
          const amount = captureAmount(resource);
          if (amount.minor === 199 && amount.currency === 'USD') {
            const { error } = await service.rpc('refund_boost_order', {
              p_order: order.id,
              p_transaction_id: String(resource.id ?? `event-${eventId}`),
              p_kind: eventType.endsWith('REVERSED') ? 'chargeback' : 'refund',
              p_amount_minor: 199,
              p_payload: { source: 'webhook', eventId },
            });
            if (error) throw error;
            outcome = 'reversal_processed';
          } else {
            outcome = 'partial_reversal_requires_review';
          }
        }
      }
    }

    const { error: storeError } = await service.from('webhook_events').update({
      status: 'processed',
      processed_at: new Date().toISOString(),
      attempts: 1,
      last_error: null,
      payload: {
        eventType,
        providerOrderId,
        outcome,
      },
    }).eq('id', storedEvent.id);

    if (storeError) throw storeError;
    return NextResponse.json({ ok: true, outcome });
  } catch (error) {
    await service.from('webhook_events').update({
      status: 'failed',
      attempts: 1,
      last_error: error instanceof Error ? error.message.slice(0, 1000) : 'webhook_handler_failed',
    }).eq('id', storedEvent.id);
    return NextResponse.json({ error: 'webhook_handler_failed' }, { status: 500 });
  }
}
