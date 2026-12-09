import { adSlots, safeAdUrl } from '@/lib/gifts/ad-slots';
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/public-config';

async function readSlot(slot: string) {
  const response = await fetch(getSupabaseUrl() + '/rest/v1/rpc/get_site_ad', {
    method: 'POST', headers: { apikey: getSupabasePublishableKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_slot_key: slot }), next: { revalidate: 300, tags: ['site-ads'] },
    signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) return null;
  const row = await response.json() as Record<string, unknown>;
  if (row.found !== true) return null;
  const value = (key: string) => typeof row[key] === 'string' ? row[key] : undefined;
  const image = safeAdUrl(value('imageUrl'));
  const video = safeAdUrl(value('videoUrl'));
  const ad = { title: value('title'), body: value('body'), label: value('ctaText'), url: safeAdUrl(value('ctaUrl')), image, video, slot };
  return ad.title || ad.body || image || video || (ad.label && ad.url) ? ad : null;
}

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get('slot');
  const slot = adSlots.some(([key]) => key === requested) ? requested! : 'sitewide';
  const ad = await readSlot(slot).catch(() => null) ?? (slot === 'sitewide' ? null : await readSlot('sitewide').catch(() => null));
  return Response.json({ ad }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } });
}
