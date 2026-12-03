import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { GIFT_GROWTH, type GrowthTool } from '@/lib/gifts/growth';

export const dynamic = 'force-dynamic';
type Creative = { headline?: string; body?: string; url?: string };
type Placement = { slot: GrowthTool; draft: Creative | null; published: Creative | null };

async function save(form: FormData) {
  'use server';
  const access = await requireAdmin(['super_admin','finance']);
  if (!access) return redirect('/iniciar-sesion');
  const slot = String(form.get('slot') ?? '');
  const action = String(form.get('action') ?? '');
  const headline = String(form.get('headline') ?? '').trim();
  const body = String(form.get('body') ?? '').trim();
  const raw = String(form.get('url') ?? '').trim();
  let url = '';
  if (action !== 'unpublish') {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) throw Error('Invalid destination');
      url = parsed.href;
    } catch { return redirect('/admin/ads/gifts?status=invalid'); }
  }
  const { error } = await access.admin.rpc('admin_gift_sponsor_update', {
    p_slot: slot, p_action: action, p_headline: headline, p_body: body, p_url: url,
  });
  return redirect('/admin/ads/gifts?status=' + (error ? 'error' : action));
}

export default async function GiftAdvertiserAdmin({searchParams}: {searchParams:Promise<{status?:string}>}) {
  const access = await requireAdmin(['super_admin','finance']);
  if (!access) return null;
  const { status } = await searchParams;
  const { data, error } = await access.admin.rpc('admin_gift_sponsor_list');
  const placements = (data ?? []) as Placement[];
  const notices: Record<string,string> = {
    save:'Borrador guardado.', publish:'Anuncio publicado para cuando la publicidad comercial esté habilitada.',
    unpublish:'Anuncio retirado.', invalid:'Usa una dirección HTTPS sin credenciales.', error:'No se guardó el anuncio. Revisa los campos y vuelve a intentarlo.',
  };
  return <section>
    <p><Link href="/admin/ads">Volver a publicidad</Link></p>
    <h2>Publicidad en las herramientas gratuitas</h2>
    <p>Cada herramienta admite un anuncio. La invitación a anunciantes se muestra cuando un espacio está vacío o la publicidad comercial está desactivada.</p>
    {status && notices[status] && <p role="status" className="adminNotice">{notices[status]}</p>}
    {error && <p role="alert" className="adminNotice danger">Los espacios publicitarios no están disponibles.</p>}
    <div className="adminCardGrid">{placements.map(({slot,draft,published})=><article className="adminPanel" key={slot}>
      <h3>{GIFT_GROWTH[slot].title}</h3>
      <p>{published ? 'Publicado · '+published.headline : 'Sin anuncio publicado'}</p>
      <form action={save} className="adminForm">
        <input type="hidden" name="slot" value={slot}/>
        <label>Titular<input name="headline" defaultValue={draft?.headline} maxLength={100} required/></label>
        <label>Descripción<textarea name="body" defaultValue={draft?.body} maxLength={260} rows={2}/></label>
        <label>Destino HTTPS<input name="url" type="url" defaultValue={draft?.url} maxLength={500} required/></label>
        <div className="adminInlineActions">
          <button name="action" value="save">Guardar borrador</button>
          <button name="action" value="publish">Publicar</button>
          {published && <button name="action" value="unpublish" formNoValidate>Retirar</button>}
        </div>
      </form>
    </article>)}</div>
  </section>;
}
