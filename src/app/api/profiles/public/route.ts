import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { signMediaPaths } from '@/lib/showcase/server';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  if (!(await hasAgeDeclaration())) return NextResponse.json({ error: 'age_confirmation_required' }, { status: 403, headers });
  const url = new URL(request.url);
  const city = url.searchParams.get('ciudad') ?? null;
  const district = url.searchParams.get('distrito') ?? null;
  const query = url.searchParams.get('q') ?? null;
  const sort = url.searchParams.get('orden') ?? 'recommended';
  const verified = url.searchParams.get('verificado') === '1';
  const hasPhoto = url.searchParams.get('con_foto') === '1';
  const limit = Math.min(Number(url.searchParams.get('limit') ?? 24) || 24, 60);
  const offset = Math.max(Number(url.searchParams.get('offset') ?? 0) || 0, 0);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_public_profiles_page', {
    p_city: city,
    p_district: district,
    p_query: query,
    p_verified: verified,
    p_has_photo: hasPhoto,
    p_sort: sort,
    p_offset: offset,
    p_limit: limit,
    p_age_min: url.searchParams.get('edad_min') ? Number(url.searchParams.get('edad_min')) : null,
    p_age_max: url.searchParams.get('edad_max') ? Number(url.searchParams.get('edad_max')) : null,
    p_language: url.searchParams.get('idioma') ?? null,
    p_has_video: url.searchParams.get('con_video') === '1',
  });
  if (error) {
    // A missing RPC means the production database migration has not been
    // applied. Report a real service error instead of an empty zero-user list.
    return NextResponse.json({ profiles: [], error: 'directory_unavailable' }, { status: 503, headers });
  }
  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  const signed = await signMediaPaths(rows.map((row) => (typeof row.photo_url === 'string' ? row.photo_url : null)), 'profile-photos');
  const profiles = rows.map((row) => ({
    ...row,
    photo_url: typeof row.photo_url === 'string' ? (signed.get(row.photo_url) ?? null) : null,
  }));
  return NextResponse.json({ profiles }, { headers });
}
