import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin/auth';
import { listMailbox, mailboxConfig, mailboxReply, readMailbox, sendMailbox } from '@/lib/gifts/resend-mailbox';
import { InterfaceIcon } from '@/components/interface/icon';
import { MailCompose } from '@/components/admin/mail-compose';

export const dynamic = 'force-dynamic';

const path = '/admin/email/buzon';
const calendar = new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Lima' });
type Folder = 'inbox' | 'sent' | 'compose';

function mailboxLink(folder: Folder, after?: string, id?: string) {
  const params = new URLSearchParams();
  if (folder !== 'inbox') params.set('folder', folder);
  if (after) params.set('after', after);
  if (id) params.set('id', id);
  const query = params.toString();
  return query ? path + '?' + query : path;
}

async function send(_: string, form: FormData): Promise<string> {
  'use server';
  if (!await requireAdmin(['super_admin'])) redirect('/iniciar-sesion?next=/admin');
  const input = {
    to: String(form.get('to') ?? ''), subject: String(form.get('subject') ?? ''),
    text: String(form.get('text') ?? ''), key: String(form.get('key') ?? ''),
  };
  try {
    await sendMailbox(input);
  } catch (error) {
    return error instanceof z.ZodError
      ? 'Revisa la dirección, el asunto y el mensaje.'
      : 'El proveedor no confirmó el envío. Puedes intentar de nuevo.';
  }
  redirect(path + '?folder=sent&status=sent');
}

export default async function MailboxPage({ searchParams }: {
  searchParams: Promise<{ folder?: string; id?: string; status?: string; after?: string }>;
}) {
  if (!await requireAdmin(['super_admin'])) {
    return <section className="adminPanel"><h2>Buzón de CitaFuego</h2>
      <p>El buzón requiere el rol Super Admin.</p><Link href="/admin">Volver a Administración</Link></section>;
  }
  const config = mailboxConfig();
  const params = await searchParams;
  const folder = params.folder === 'sent' || params.folder === 'compose' ? params.folder : 'inbox';
  const after = z.string().uuid().safeParse(params.after);
  const cursor = after.success ? after.data : undefined;
  let list: Awaited<ReturnType<typeof listMailbox>> = { emails: [], next: undefined };
  let selected: Awaited<ReturnType<typeof readMailbox>> = null;
  let error = false;
  if (config) {
    try {
      const direction = folder === 'sent' ? 'sent' : 'inbox';
      [list, selected] = await Promise.all([
        folder === 'compose' ? list : listMailbox(direction, cursor),
        params.id ? readMailbox(params.id, direction) : null,
      ]);
    } catch { error = true; }
  }
  const reply = folder === 'compose' && selected ? mailboxReply(selected) : null;
  return <section className="adminMailbox">
    <div className="adminSectionHeader">
      <div><h2>Buzón de CitaFuego</h2>{config && <p data-no-admin-translate>{config.mailbox}</p>}</div>
      <Link href="/admin/email" className="adminButton">Email y acceso social</Link>
    </div>
    {!config ? <p className="adminNotice warn" role="status">El buzón necesita una dirección verificada y acceso a Resend.</p> : <>
      <nav className="adminMailboxNav" aria-label="Carpetas del buzón">
        <Link className="adminButton" aria-current={folder === 'inbox' ? 'page' : undefined} href={path}><InterfaceIcon name="box"/>Recibidos</Link>
        <Link className="adminButton" aria-current={folder === 'sent' ? 'page' : undefined} href={mailboxLink('sent')}><InterfaceIcon name="sent"/>Enviados</Link>
        <Link className="adminButton" aria-current={folder === 'compose' ? 'page' : undefined} href={mailboxLink('compose')}><InterfaceIcon name="write"/>Redactar</Link>
      </nav>
      {params.status === 'sent' && <p className="adminNotice ok" role="status">Resend aceptó el mensaje para entrega.</p>}
      {error && <p className="adminNotice danger" role="alert">No se pudo consultar el buzón. Intenta de nuevo.</p>}
      {folder === 'compose' ? <MailCompose key={params.id ?? 'new'} send={send} requestId={randomUUID()} reply={reply} /> : <>
        <div className="adminPanel">
          <ul className="adminMailboxList">{list.emails.map((email) => <li key={email.id}>
            <Link href={mailboxLink(folder, cursor, email.id)} prefetch={false} aria-current={selected?.id === email.id ? 'true' : undefined}>
              <span data-no-admin-translate>{folder === 'sent' ? email.to.join(', ') : email.from}</span>
              {email.subject ? <strong data-no-admin-translate>{email.subject}</strong> : <strong>Sin asunto</strong>}
              <time dateTime={email.created_at}>{calendar.format(new Date(email.created_at))}</time>
            </Link>
          </li>)}</ul>
          {!error && !list.emails.length && <p>Esta carpeta está vacía en esta página.</p>}
          {list.next && <Link className="adminButton" prefetch={false} href={mailboxLink(folder, list.next)}>Más mensajes</Link>}
        </div>
        {selected && <article className="adminPanel" aria-label="Mensaje">
          <h3>{selected.subject ? <span data-no-admin-translate>{selected.subject}</span> : 'Sin asunto'}</h3>
          <p>De <span data-no-admin-translate>{selected.from}</span></p>
          <p>Para <span data-no-admin-translate>{selected.to.join(', ')}</span></p>
          {selected.text ? <p className="adminMailboxMessage" data-no-admin-translate>{selected.text}</p>
            : <p>Este mensaje no incluye texto plano. Puedes consultar el original en Resend.</p>}
          {folder === 'inbox' && <Link className="adminButton" prefetch={false}
            href={mailboxLink('compose', undefined, selected.id)}><InterfaceIcon name="write"/>Responder</Link>}
        </article>}
      </>}
    </>}
  </section>;
}
