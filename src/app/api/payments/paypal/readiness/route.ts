import { NextResponse } from 'next/server';
import { getPaypalReadiness } from '@/lib/paypal/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getPaypalReadiness(), { headers: { 'cache-control': 'no-store' } });
}
