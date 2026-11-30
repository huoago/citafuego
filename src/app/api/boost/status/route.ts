import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_boost_dashboard');
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
    return NextResponse.json({ error: 'boost_status_unavailable' }, { status: 503 });
  }
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}
