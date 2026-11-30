import { NextResponse } from 'next/server';

// Yape (S/6.99) requires the operator's Yape Empresas / payment-processor
// credentials. Until those exist, the channel stays closed: no QR is rendered
// and no order can be marked paid. This endpoint never fabricates readiness.
export async function GET() {
  const configured = Boolean(process.env.YAPE_MERCHANT_ACCOUNT && process.env.YAPE_VERIFY_SECRET);
  return NextResponse.json({
    channel: 'yape',
    configured,
    pricePEN: 6.99,
    available: false,
    reason: configured ? 'configured_but_not_verified' : 'missing_merchant_credentials',
  });
}
