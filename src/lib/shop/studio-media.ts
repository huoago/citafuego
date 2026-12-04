import 'server-only';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { estimateAiPrice } from '@/lib/gifts/ai-pricing';
import { createServiceClient } from '@/lib/supabase/service';
import { STUDIO_MUSIC, STUDIO_VIDEO } from './studio-products';

const api = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks';
export const studioBucket = 'shop-studio-private';
export const maxVideoBytes = 20 * 1024 * 1024;
export const maxSongBytes = 4 * 1024 * 1024;
export type StudioService = ReturnType<typeof createServiceClient>;
export type StudioEdition = {
  id: string; sku: string; state: string; updated_at: string;
  provider_ref: string | null; object_path: string | null; artwork: string | null;
};

export function seedanceSetup() {
  const key = process.env.CITAFUEGO_SEEDANCE_API_KEY?.trim();
  const model = process.env.CITAFUEGO_SEEDANCE_MODEL?.trim();
  const host = process.env.CITAFUEGO_SEEDANCE_OUTPUT_HOST?.trim().toLowerCase();
  return key && model && host && /^[a-z0-9.-]+$/.test(host) ? { key, model, host } : null;
}

export function sunoCommercialEnabled() {
  return process.env.CITAFUEGO_SUNO_COMMERCIAL_APPROVED === 'true';
}

export async function studioMediaOffer(sku: string) {
  const prefix = sku === STUDIO_VIDEO ? 'SEEDANCE' : 'SUNO';
  if (sku === STUDIO_VIDEO ? !seedanceSetup() : sku !== STUDIO_MUSIC || !sunoCommercialEnabled()) return null;
  if (process.env['CITAFUEGO_' + prefix + '_SALE_ENABLED'] !== 'true') return null;
  const read = (key: string) => Number(process.env['CITAFUEGO_' + prefix + '_' + key] ?? NaN);
  const floor = estimateAiPrice({
    modelMinor: read('MODEL_COST_MINOR'), operatingMinor: read('OPERATING_COST_MINOR'),
    reserveMinor: read('RESERVE_MINOR'), fixedFeeMinor: read('FIXED_FEE_MINOR'),
    paymentFeeBps: read('PAYMENT_FEE_BPS'), marginBps: read('MARGIN_BPS'),
  });
  if (!floor || read('MARGIN_BPS') <= 0) return null;
  try {
    const { data, error } = await createServiceClient().from('gift_products')
      .select('price_minor_pen').eq('id', sku).eq('active', true).maybeSingle();
    return !error && data && data.price_minor_pen >= floor.amountMinor ? data.price_minor_pen as number : null;
  } catch { return null; }
}

async function seedanceRequest(setup: NonNullable<ReturnType<typeof seedanceSetup>>, path: string, options?: RequestInit) {
  const response = await fetch(api + path, {
    ...options, cache: 'no-store', signal: AbortSignal.timeout(12_000),
    headers: { Authorization: 'Bearer ' + setup.key, 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error('seedance_provider_error');
  return response.json() as Promise<unknown>;
}

export async function submitSeedance(setup: NonNullable<ReturnType<typeof seedanceSetup>>, brief: string, edition: string) {
  const data = await seedanceRequest(setup, '', {
    method: 'POST',
    body: JSON.stringify({ model: setup.model, duration: 5, resolution: '480p', ratio: '9:16',
      content: [{ type: 'text', text: brief + '\nVisual variation reference: ' + edition }],
    }),
  });
  return z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]{5,100}$/) }).parse(data).id;
}

export async function getSeedance(setup: NonNullable<ReturnType<typeof seedanceSetup>>, id: string) {
  if (!/^[a-zA-Z0-9_-]{5,100}$/.test(id)) throw new Error('invalid_provider_id');
  const result = z.object({
    status: z.enum(['queued', 'running', 'succeeded', 'failed', 'cancelled', 'expired']),
    content: z.object({ video_url: z.string().url().optional() }).nullish(),
  }).parse(await seedanceRequest(setup, '/' + id));
  if (result.status !== 'succeeded') return result.status === 'queued' || result.status === 'running' ? 'running' : 'failed';
  return result.content?.video_url ?? 'failed';
}

export async function readSeedanceOutput(link: string, host: string) {
  const url = new URL(link);
  if (url.protocol !== 'https:' || url.host !== host || url.username || url.password) throw new Error('untrusted_video_host');
  const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(18_000) });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > maxVideoBytes) {
    throw new Error('video_unavailable');
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      bytes += result.value.length;
      if (bytes > maxVideoBytes) throw new Error('video_too_large');
      chunks.push(result.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const file = Buffer.concat(chunks);
  if (file.length < 16 || file.toString('ascii', 4, 8) !== 'ftyp') throw new Error('invalid_mp4');
  return file;
}

export async function publishStudioMedia(
  service: StudioService, edition: StudioEdition, file: Buffer, providerRef: string,
) {
  const extension = edition.sku === STUDIO_MUSIC ? 'mp3' : 'mp4';
  const sha256 = createHash('sha256').update(file).digest('hex');
  // Separate upload attempts so an expired worker can never overwrite an accepted file.
  const path = edition.id + '/' + crypto.randomUUID() + '.' + extension;
  const storage = service.storage.from(studioBucket);
  const uploaded = await storage.upload(path, file, {
    contentType: extension === 'mp3' ? 'audio/mpeg' : 'video/mp4', upsert: false,
  });
  if (uploaded.error) throw new Error('storage_error');
  const publication = await service.from('shop_studio_editions').update({
    state: 'media_ready', object_path: path, content_sha256: sha256, provider_ref: providerRef, updated_at: new Date().toISOString(),
  }).eq('id', edition.id).eq('state', 'finalizing').eq('updated_at', edition.updated_at).select('id').maybeSingle();
  if (publication.error?.code === '23505' || (!publication.data && !publication.error)) {
    await storage.remove([path]);
  }
  if (!publication.data || publication.error) throw new Error('publication_failed');
}
