import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { requireModuleEnabled } from '@/lib/features/modules';

const schema = z.object({
  path: z.string().min(1).max(512).regex(/^[a-zA-Z0-9/_.-]+$/),
});

export async function POST(request: Request) {
  const gate = await requireModuleEnabled('VIDEO_UPLOAD_ENABLED');
  if (!gate.ok) return gate.response;
  const me = await getAuthenticatedUserId();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_path' }, { status: 400 });
  if (!parsed.data.path.startsWith(`${me}/`)) return NextResponse.json({ error: 'path_ownership' }, { status: 403 });
  const supabase = await createClient();
  const { data, error } = await supabase.from('profile_videos').insert({
    user_id: me,
    storage_path: parsed.data.path,
    status: 'pending',
  }).select('id,status').single();
  if (error) return NextResponse.json({ error: 'db_unavailable', detail: String(error.message) }, { status: 503 });
  return NextResponse.json({ ok: true, video: data });
}

export async function DELETE(request: Request) {
  const me = await getAuthenticatedUserId();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id : null;
  if (!id) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
  const supabase = await createClient();
  const { error } = await supabase.from('profile_videos').update({ status: 'removed' }).eq('id', id).eq('user_id', me);
  if (error) return NextResponse.json({ error: 'db_unavailable', detail: String(error.message) }, { status: 503 });
  return NextResponse.json({ ok: true });
}
