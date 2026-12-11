import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

export async function POST() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const service = createServiceClient();
  // Soft-delete: anonymize the public profile and mark it deleted. Historic orders
  // and receipts are preserved (legal/accounting); the profile is no longer visible.
  const { error } = await service
    .from('profiles')
    .update({
      display_name: 'Usuario eliminado',
      bio: '',
      district: null,
      occupation: null,
      verification_badge: false,
      identity_verification_badge: false,
      profile_completion: 0,
      status: 'deleted',
      last_active_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) return Response.json({ error: 'delete_failed' }, { status: 500 });

  // Revoke all sessions for this account (global scope). Best effort.
  try { await service.auth.admin.signOut(session.access_token, 'global'); } catch { /* best effort */ }

  return Response.json({ ok: true, deleted: true });
}
