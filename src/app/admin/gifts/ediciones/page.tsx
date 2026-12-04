import Link from 'next/link';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';
import { createServiceClient } from '@/lib/supabase/service';
import { maxSongBytes, publishStudioMedia, sunoCommercialEnabled } from '@/lib/shop/studio-media';
import { STUDIO_MUSIC } from '@/lib/shop/studio-products';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export const metadata = { ...privateMetadata, title: 'Ediciones de CitaFuego Shop' };

async function deliver(form: FormData) {
  'use server';
  if (!await requireAdmin(['super_admin'])) redirect('/iniciar-sesion');
  const input = z.object({ id: z.string().uuid(), track: z.string().trim().regex(/^[A-Za-z0-9_-]{8,80}$/) })
    .safeParse({ id: form.get('id'), track: form.get('track') });
  const file = form.get('audio');
  if (!sunoCommercialEnabled() || !input.success || !(file instanceof File) || file.size < 16 || file.size > maxSongBytes) {
    redirect('/admin/gifts/ediciones?status=error');
  }
  const audio = Buffer.from(await file.arrayBuffer());
  if (audio.toString('ascii', 0, 3) !== 'ID3' && !(audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)) {
    redirect('/admin/gifts/ediciones?status=error');
  }
  const service = createServiceClient();
  const edition = await service.from('shop_studio_editions').select('id,sku,state,updated_at,order_id,provider_ref,object_path,artwork')
    .eq('id', input.data.id).eq('sku', STUDIO_MUSIC).maybeSingle();
  if (!edition.data || edition.error) redirect('/admin/gifts/ediciones?status=error');
  const [order, active] = await Promise.all([
    service.from('gift_orders').select('id').eq('id', edition.data.order_id).eq('status', 'captured').maybeSingle(),
    service.from('shop_entitlements').select('id').eq('order_id', edition.data.order_id)
      .eq('sku', STUDIO_MUSIC).eq('status', 'active').maybeSingle(),
  ]);
  if (!order.data || !active.data) redirect('/admin/gifts/ediciones?status=error');
  const row = edition.data;
  if (row.state !== 'music_requested'
      && (row.state !== 'finalizing' || Date.now() - Date.parse(row.updated_at) <= 90_000)) {
    redirect('/admin/gifts/ediciones?status=error');
  }
  const updated_at = new Date().toISOString();
  const claim = await service.from('shop_studio_editions').update({ state: 'finalizing', updated_at })
    .eq('id', row.id).eq('state', row.state).eq('updated_at', row.updated_at).select('id').maybeSingle();
  if (!claim.data || claim.error) redirect('/admin/gifts/ediciones?status=error');
  try {
    await publishStudioMedia(service, { ...row, updated_at }, audio, 'suno:' + input.data.track);
  } catch {
    await service.from('shop_studio_editions').update({ state: 'music_requested' })
      .eq('id', row.id).eq('state', 'finalizing').eq('updated_at', updated_at);
    redirect('/admin/gifts/ediciones?status=error');
  }
  redirect('/admin/gifts/ediciones?status=ready');
}

export default async function ShopEditions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!await requireAdmin(['super_admin'])) return null;
  const { status } = await searchParams;
  const enabled = sunoCommercialEnabled();
  const jobs = await createServiceClient().from('shop_studio_editions')
    .select('id,sku,state,provider_ref,brief').in('state', ['music_requested','needs_review','finalizing'])
    .order('created_at').limit(60);
  return <section>
    <p><Link href="/admin/gifts">CitaFuego Gifts</Link></p>
    <h1>Ediciones pendientes</h1>
    {status === 'ready' && <p role="status">Edición publicada en la orden.</p>}
    {status === 'error' && <p role="alert">No se publicó la edición. Revisa el archivo, la referencia y el estado de la orden.</p>}
    {jobs.error && <p role="alert">No se pudieron consultar las ediciones.</p>}
    {jobs.data?.length === 0 && <p>No hay ediciones pendientes.</p>}
    {jobs.data?.map((job) => <article className="adminPanel" key={job.id}>
      <h2>{job.sku === STUDIO_MUSIC ? 'Canción Suno' : 'Video Seedance'} · {job.id}</h2>
      <p>{job.state}{job.provider_ref && ' · ' + job.provider_ref}</p>
      <p>{typeof job.brief?.prompt === 'string' && job.brief.prompt}</p>
      {job.sku === STUDIO_MUSIC && enabled && <form className="adminForm" action={deliver}>
        <p><a href="https://suno.com/mcp" target="_blank" rel="noreferrer">Abrir Suno oficialmente</a></p>
        <input type="hidden" name="id" value={job.id} />
        <label>Identificador de la canción Suno<input name="track" required maxLength={80} /></label>
        <label>MP3 autorizado para uso comercial (máximo 4 MB)<input type="file" name="audio" accept=".mp3,audio/mpeg" required /></label>
        <button className="adminButton primary">Entregar a esta orden</button>
      </form>}
    </article>)}
  </section>;
}
