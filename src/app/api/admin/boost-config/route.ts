import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

const schema = z.object({
  key: z.string().min(1).max(80),
  value: z.union([z.number(), z.boolean()]),
  reason: z.string().trim().min(3).max(500),
});

export async function POST(request: Request) {
  const auth = await requireAdmin(['super_admin', 'growth']);
  if (!auth) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  const { data, error } = await auth.admin.rpc('admin_update_boost_config', {
    p_key: parsed.data.key,
    p_value: parsed.data.value,
    p_reason: parsed.data.reason,
  });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
    return NextResponse.json({ error: error.message.includes('forbidden') ? 'forbidden' : 'config_update_failed' }, { status: 409 });
  }
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}
