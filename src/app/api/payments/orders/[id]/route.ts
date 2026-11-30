import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'invalid_order' }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('payment_orders')
    .select('id,product_id,provider,provider_order_id,amount_minor,currency,status,created_at,captured_at,failure_reason')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
    return NextResponse.json({ error: 'order_lookup_failed' }, { status: 503 });
  }
  if (!data) return NextResponse.json({ error: 'order_not_found' }, { status: 404 });

  const { data: transactions } = await supabase
    .from('payment_transactions')
    .select('kind,amount_minor,currency,status,created_at')
    .eq('order_id', id)
    .order('created_at', { ascending: false });

  return NextResponse.json({ order: data, transactions: transactions ?? [] }, { headers: { 'cache-control': 'no-store' } });
}
