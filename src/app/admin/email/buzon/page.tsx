import Link from 'next/link';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/admin/auth';
import { listMailbox, mailboxConfig, readMailbox, sendMailbox } from '@/lib/gifts/resend-mailbox';

export const dynamic = 'force-dynamic';

async function send(form: FormData) {
  'use server';
  const admin = await requireAdmin(['super_admin']);
  if (!admin) return redirect('/iniciar-sesion');
  try {
    await sendMailbox({ to: String(form.get('to') ?? ''), subject: String(form.get('subject') ?? ''),
      text: String(form.get('text') ?? ''), key: String(form.get('key') ?? '') });
  } catch { return redirect('/admin/email/buzon?status=error'); }
  return redirect('/admin/email/buzon?folder=sent&status=sent');
}

export default async function MailboxPage({ searchParams }: { searchParams: Promise<{folder?:string; id?:string; status?:string}> }) {
  const access = await requireAdmin(['super_admin']);
  if (!access) return null;
  const config = mailboxConfig();
  const params = await searchParams;
  const direction = params.folder === 'sent' ? 'sent' : 'inbox';
  let entries: Awaited<ReturnType<typeof listMailbox>> = [];
  let selected: Awaited<ReturnType<typeof readMailbox>> = null;
  let error = false;
  if (config) {
    try {
      entries = await listMailbox(direction);
      if (params.id && entries.some((item) => item.id === params.id)) selected = await readMailbox(params.id, direction);
    } catch { error = true; }
  }
  return <section>
    <p><Link href="/admin/email">Volver a Email</Link></p>
    <h2>Buzón de CitaFuego</h2>
    {!config ? <p role="status">Pendiente de activar. Se necesita una dirección de CitaFuego verificada y un acceso al proveedor de correo.</p> : <>
      <p>{config.mailbox}</p>
      <nav className="adminInlineActions" aria-label="Carpetas del buzón"><Link href="/admin/email/buzon">Recibidos</Link><Link href="/admin/email/buzon?folder=sent">Enviados</Link></nav>
      {params.status === 'sent' && <p role="status">El proveedor aceptó el mensaje para entrega.</p>}
      {(error || params.status === 'error') && <p role="alert">No se completó la operación. Comprueba la configuración y vuelve a intentarlo.</p>}
      <ul>{entries.map((email) => <li key={email.id}><Link href={'/admin/email/buzon?folder='+direction+'&id='+email.id}>
        {email.subject || 'Sin asunto'} · {direction === 'sent' ? email.to.join(', ') : email.from}
      </Link></li>)}</ul>
      {!error && !entries.length && <p>Esta carpeta está vacía.</p>}
      {selected && <article className="adminPanel">
        <h3>{selected.subject || 'Sin asunto'}</h3>
        <p>{selected.from} → {selected.to.join(', ')}</p>
        <time>{selected.created_at}</time>
        <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{selected.text || 'Este correo no incluye una versión en texto.'}</p>
      </article>}
      <form action={send} className="adminForm">
        <h3>Redactar correo</h3>
        <input type="hidden" name="key" value={randomUUID()}/>
        <label>Para<input name="to" type="email" maxLength={254} required/></label>
        <label>Asunto<input name="subject" maxLength={160} required/></label>
        <label>Mensaje<textarea name="text" maxLength={10000} rows={7} required/></label>
        <button className="adminButton primary">Enviar correo</button>
      </form>
    </>}
  </section>;
}
