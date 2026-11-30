import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  profileId: z.string().uuid(),
  sessionId: z.string().trim().min(8).max(128).regex(/^[A-Za-z0-9._:-]+$/),
  source: z.enum(['profile_detail', 'match', 'search']).default('profile_detail'),
});

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_visit' }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('record_profile_visit', {
    p_profile: parsed.data.profileId,
    p_session_id: parsed.data.sessionId,
    p_source: parsed.data.source,
  });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
    return NextResponse.json({ error: 'visit_rejected' }, { status: 400 });
  }
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}
