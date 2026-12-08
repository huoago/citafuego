import { NextResponse } from 'next/server';
import { getPublicDirectoryRows } from '@/lib/showcase/server';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  if (!(await hasAgeDeclaration())) return NextResponse.json({ error: 'age_confirmation_required' }, { status: 403, headers });
  const url = new URL(request.url);
  const profiles = await getPublicDirectoryRows({
    city: url.searchParams.get('ciudad') ?? undefined,
    district: url.searchParams.get('distrito') ?? undefined,
    query: url.searchParams.get('q') ?? undefined,
    sort: url.searchParams.get('orden') ?? undefined,
    verified: url.searchParams.get('verificado') === '1',
    hasPhoto: url.searchParams.get('con_foto') === '1',
    limit: Math.min(Number(url.searchParams.get('limit') ?? 24) || 24, 60),
    offset: Math.max(Number(url.searchParams.get('offset') ?? 0) || 0, 0),
    ageMin: url.searchParams.get('edad_min') ? Number(url.searchParams.get('edad_min')) : undefined,
    ageMax: url.searchParams.get('edad_max') ? Number(url.searchParams.get('edad_max')) : undefined,
    language: url.searchParams.get('idioma') ?? undefined,
    hasVideo: url.searchParams.get('con_video') === '1',
  });
  if (!profiles) {
    return NextResponse.json({ profiles: [], error: 'directory_unavailable' }, { status: 503, headers });
  }
  return NextResponse.json({ profiles }, { headers });
}
