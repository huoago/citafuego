import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({
  public_visibility: z.enum(['public', 'authenticated', 'hidden']).optional(),
  public_index_enabled: z.boolean().optional(),
  show_age: z.boolean().optional(),
  show_city: z.boolean().optional(),
  show_district: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'empty_patch' });

export async function PATCH(request: Request) {
  const me = await getAuthenticatedUserId();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_patch' }, { status: 400 });
  const supabase = await createClient();
  const { error } = await supabase.from('profiles').update(parsed.data).eq('id', me);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, saved: true });
}
