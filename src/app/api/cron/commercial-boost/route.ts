import { NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

const GITHUB_ISSUER = 'https://token.actions.githubusercontent.com';
const GITHUB_JWKS = createRemoteJWKSet(new URL('https://token.actions.githubusercontent.com/.well-known/jwks'));
const EXPECTED_REPOSITORY = 'huoago/citafuego';
const EXPECTED_AUDIENCE = 'citafuego-cron';

async function authorized(request: Request) {
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (!supplied) return false;
  const staticSecret = process.env.BOOST_CRON_SECRET?.trim() || process.env.COMMERCIAL_CRON_SECRET?.trim();
  if (staticSecret && supplied === staticSecret) return true;

  try {
    const { payload } = await jwtVerify(supplied, GITHUB_JWKS, {
      issuer: GITHUB_ISSUER,
      audience: EXPECTED_AUDIENCE,
    });
    return payload.repository === EXPECTED_REPOSITORY
      && payload.ref === 'refs/heads/main'
      && ['schedule', 'workflow_dispatch'].includes(String(payload.event_name));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!await authorized(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!getSupabaseServerSecret()) return NextResponse.json({ error: 'service_role_not_configured' }, { status: 503 });
  try {
    const service = createServiceClient();
    const { data, error } = await service.rpc('run_boost_maintenance');
    if (error) {
      if (/does not exist|schema cache/i.test(error.message)) return NextResponse.json({ error: 'migration_pending' }, { status: 503 });
      throw error;
    }
    return NextResponse.json(data ?? { ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message.slice(0, 200) : 'maintenance_failed' }, { status: 500 });
  }
}
