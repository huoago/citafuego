import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({
  userId: z.string().uuid(),
  status: z.enum(['pending', 'approved', 'rejected', 'hidden']),
  note: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const me = await getAuthenticatedUserId();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_set_directory_status', {
    p_user: parsed.data.userId,
    p_status: parsed.data.status,
    p_note: parsed.data.note ?? null,
  });
  if (error) return NextResponse.json({ error: String(error.message) }, { status: error.message.includes('forbidden') ? 403 : 400 });
  return NextResponse.json({ ok: true, data });
}
