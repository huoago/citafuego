import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const channelSchema = z.object({ in_app: z.boolean(), email: z.boolean(), push: z.boolean() });
const prefsSchema = z.object({
  likes: channelSchema, matches: channelSchema, chats: channelSchema,
  transactions: channelSchema, security: channelSchema,
});

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const { data, error } = await supabase.rpc('get_my_notification_prefs');
  if (error) return Response.json({ error: 'query_failed' }, { status: 500 });
  return Response.json({ prefs: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = prefsSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'invalid_prefs' }, { status: 400 });
  const { error } = await supabase.rpc('save_my_notification_prefs', { p_prefs: parsed.data });
  if (error) return Response.json({ error: 'save_failed' }, { status: 500 });
  return Response.json({ ok: true });
}
