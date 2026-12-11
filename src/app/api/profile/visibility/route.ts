import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const { data, error } = await supabase.rpc('get_my_visibility');
  if (error) return Response.json({ hidden: false });
  return Response.json(data ?? { hidden: false });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = z.object({ hidden: z.boolean() }).safeParse(body);
  if (!parsed.success) return Response.json({ error: 'invalid_payload' }, { status: 400 });
  const { error } = await supabase.rpc('set_my_visibility', { p_hidden: parsed.data.hidden });
  if (error) return Response.json({ error: 'save_failed' }, { status: 500 });
  return Response.json({ ok: true, hidden: parsed.data.hidden });
}
