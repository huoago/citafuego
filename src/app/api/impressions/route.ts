import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  targetUserId: z.string().uuid(),
  sessionId: z.string().trim().min(8).max(128).regex(/^[A-Za-z0-9._:-]+$/),
  visibleRatio: z.number().min(0.5).max(1),
  durationMs: z.number().int().min(1000).max(300000),
  source: z.enum(['discover', 'swipe', 'nearby', 'profile_card', 'search']).default('discover'),
});

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_impression' }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('record_profile_impression', {
    p_profile: parsed.data.targetUserId,
    p_session_id: parsed.data.sessionId,
    p_visible_ratio: parsed.data.visibleRatio,
    p_duration_ms: parsed.data.durationMs,
    p_source: parsed.data.source,
  });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
    if (error.message.includes('impression_rate_limited')) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    return NextResponse.json({ error: 'impression_rejected' }, { status: 400 });
  }
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}
