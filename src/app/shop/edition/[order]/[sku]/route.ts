import { cookies } from 'next/headers';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/service';
import { listShopEditions } from '@/lib/shop/ownership';
import { generateStudioArtwork } from '@/lib/shop/studio-art';
import { SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';
import { isDesignEdition, isStudioMedia, STUDIO_MUSIC, STUDIO_VIDEO } from '@/lib/shop/studio-products';
import { getSeedance, publishStudioMedia, readSeedanceOutput, seedanceSetup, studioBucket, submitSeedance,
  sunoCommercialEnabled, type StudioEdition, type StudioService } from '@/lib/shop/studio-media';

export const dynamic = 'force-dynamic';
export const maxDuration = 55;
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const uuid = z.string().uuid();
const clean = (limit: number) => z.string().trim().min(1).max(limit)
  .refine((value) => Array.from(value).every((character) => {
    const point = character.codePointAt(0)!;
    return point === 9 || point === 10 || point === 13 || (point >= 32 && point < 0xfffe) || point >= 0x10000;
  }));
const design = z.object({ recipient: clean(42), message: clean(180), date: clean(32).optional(),
  style: z.enum(['calido', 'nocturno', 'botanico']) });
const media = z.object({ prompt: clean(900).refine((value) => value.length >= 15) });
const columns = 'id,sku,state,updated_at,provider_ref,object_path,artwork';
type Context = { params: Promise<{ order: string; sku: string }> };

function answer(state: string, status = 200) {
  return Response.json({ state }, { status, headers });
}

async function access(context: Context) {
  const { order, sku } = await context.params;
  const session = (await cookies()).get(SHOP_BUYER_COOKIE)?.value;
  if ((!isDesignEdition(sku) && !isStudioMedia(sku)) || !uuid.safeParse(order).success || !uuid.safeParse(session).success) return null;
  const service = createServiceClient();
  const receipt = await service.rpc('shop_get_order_status', { p_order: order, p_session: session });
  if (receipt.error) throw receipt.error;
  const value = z.object({ status: z.literal('captured'), entitlements: z.array(z.string()) }).safeParse(receipt.data);
  if (!value.success || !value.data.entitlements.includes(sku)) return null;
  const [purchase] = await listShopEditions(service, order, [sku]);
  if (!purchase) return null;
  const edition = await service.from('shop_studio_editions').select(columns).eq('order_id', order).eq('sku', sku).maybeSingle();
  if (edition.error) throw edition.error;
  return { order, sku, session, service, number: purchase.number, edition: edition.data as StudioEdition | null };
}

async function checkVideo(service: StudioService, edition: StudioEdition) {
  const elapsed = Date.now() - Date.parse(edition.updated_at);
  if (edition.state === 'video_submitting' && elapsed > 90_000) {
    await service.from('shop_studio_editions').update({ state: 'needs_review' })
      .eq('id', edition.id).eq('state', 'video_submitting');
    return answer('needs_review');
  }
  const expiredLease = edition.state === 'finalizing' && elapsed > 90_000;
  if ((edition.state !== 'video_running' && !expiredLease) || !edition.provider_ref) return answer(edition.state);
  const setup = seedanceSetup();
  if (!setup) return answer('provider_unavailable', 503);
  const taskId = edition.provider_ref.replace(/^seedance:/, '');
  const result = await getSeedance(setup, taskId);
  if (result === 'running') return answer('video_running');
  const updated_at = new Date().toISOString();
  const next = result === 'failed' ? 'needs_review' : 'finalizing';
  const claim = await service.from('shop_studio_editions').update({ state: next, updated_at })
    .eq('id', edition.id).eq('state', edition.state).eq('updated_at', edition.updated_at).select('id').maybeSingle();
  if (claim.error) throw claim.error;
  if (!claim.data) return answer('finalizing');
  if (result === 'failed') return answer('needs_review');
  try {
    await publishStudioMedia(service, { ...edition, updated_at }, await readSeedanceOutput(result, setup.host), edition.provider_ref);
    return answer('media_ready');
  } catch {
    await service.from('shop_studio_editions').update({ state: 'needs_review' })
      .eq('id', edition.id).eq('state', 'finalizing').eq('updated_at', updated_at);
    return answer('needs_review');
  }
}

export async function GET(request: Request, context: Context) {
  try {
    const purchase = await access(context);
    if (!purchase) return answer('not_found', 404);
    const { edition, service, number } = purchase;
    if (new URL(request.url).searchParams.get('download') !== '1') return answer(edition?.state ?? 'empty');
    if (edition?.state === 'design_ready' && edition.artwork) {
      const stamped = edition.artwork.replace('</svg>',
        '<text x="540" y="1291" text-anchor="middle" style="font: 19px monospace; paint-order: stroke; stroke: #171923; stroke-width: 4px" fill="#fff">' + number + '</text></svg>');
      return new Response(stamped, { headers: { ...headers, 'Content-Type': 'image/svg+xml; charset=utf-8',
        'Content-Disposition': 'attachment; filename="citafuego-' + number + '.svg"',
        'Content-Security-Policy': "default-src 'none'; sandbox" },
      });
    }
    if (edition?.state === 'media_ready' && edition.object_path) {
      const ext = edition.sku === STUDIO_MUSIC ? '.mp3' : '.mp4';
      const signed = await service.storage.from(studioBucket)
        .createSignedUrl(edition.object_path, 60, { download: 'citafuego-' + number + ext });
      if (signed.error || !signed.data) return answer('temporarily_unavailable', 503);
      return new Response(null, { status: 303, headers: { ...headers, Location: signed.data.signedUrl } });
    }
    return answer('not_ready', 409);
  } catch { return answer('temporarily_unavailable', 503); }
}

export async function POST(request: Request, context: Context) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer('invalid_origin', 403);
  try {
    const purchase = await access(context);
    if (!purchase) return answer('not_found', 404);
    const { order, sku, session, service, edition } = purchase;
    if (edition) return sku === STUDIO_VIDEO ? await checkVideo(service, edition) : answer(edition.state);
    const body: unknown = await request.json().catch(() => null);
    const isDesign = isDesignEdition(sku);
    const designBrief = isDesign ? design.safeParse(body) : null;
    const mediaBrief = isDesign ? null : media.safeParse(body);
    const brief = designBrief?.success ? designBrief.data : mediaBrief?.success ? mediaBrief.data : null;
    if (!brief) return answer('invalid_brief', 400);
    const setup = sku === STUDIO_VIDEO ? seedanceSetup() : null;
    if ((sku === STUDIO_VIDEO && !setup) || (sku === STUDIO_MUSIC && !sunoCommercialEnabled())) return answer('provider_unavailable', 503);
    const state = isDesign ? 'design_ready' : setup ? 'video_submitting' : 'music_requested';
    // The unique digest covers the whole design, excluding any serial number or order metadata.
    for (let attempt = 0; attempt < 3; attempt++) {
      const art = designBrief?.success ? generateStudioArtwork(sku, designBrief.data) : null;
      const reserved = await service.rpc('reserve_shop_studio_edition', {
        p_order: order, p_session: session, p_sku: sku, p_state: state, p_brief: brief,
        p_artwork: art?.artwork ?? null, p_sha256: art?.sha256 ?? null,
      });
      if (art && reserved.error?.code === '23505') continue;
      if (reserved.error) throw reserved.error;
      if (!reserved.data) return answer('check_status', 202);
      if (!setup || !mediaBrief?.success) return answer(state, 201);
      try {
        const providerId = await submitSeedance(setup, mediaBrief.data.prompt, reserved.data);
        const update = await service.from('shop_studio_editions')
          .update({ provider_ref: 'seedance:' + providerId, state: 'video_running', updated_at: new Date().toISOString() })
          .eq('id', reserved.data).eq('state', 'video_submitting').select('id').maybeSingle();
        if (!update.data || update.error) throw new Error('task_not_recorded');
        return answer('video_running', 202);
      } catch {
        // The provider may have accepted the task before a timeout. Never submit it a second time.
        await service.from('shop_studio_editions').update({ state: 'needs_review' })
          .eq('id', reserved.data).eq('state', 'video_submitting');
        return answer('needs_review');
      }
    }
    return answer('temporarily_unavailable', 503);
  } catch { return answer('temporarily_unavailable', 503); }
}
