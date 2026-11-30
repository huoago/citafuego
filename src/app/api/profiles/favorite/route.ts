import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({ profileId: z.string().uuid() });

export async function POST(request: Request) {
  const me = await getAuthenticatedUserId();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_profile' }, { status: 400 });
  if (parsed.data.profileId === me) return NextResponse.json({ error: 'invalid_target' }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('toggle_profile_favorite', { p_profile: parsed.data.profileId });
  if (error) {
    if (String(error.message).includes('not_authenticated')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const row = data as { favorited?: boolean } | null;
  return NextResponse.json({ ok: true, favorited: Boolean(row?.favorited) });
}
