'use client';

import { useActionState, useState } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';

export function MailCompose({ send, requestId, reply }: {
  send: (state: string, data: FormData) => Promise<string>;
  requestId: string;
  reply: { to: string; subject: string } | null;
}) {
  const [error, submit, pending] = useActionState(send, '');
  const [to, setTo] = useState(reply?.to ?? '');
  const [subject, setSubject] = useState(reply?.subject ?? '');
  const [message, setMessage] = useState('');

  return <form action={submit} className="adminPanel adminForm">
    <fieldset disabled={pending}>
      <legend>{reply ? 'Responder' : 'Redactar'}</legend>
      <input type="hidden" name="key" value={requestId} />
      <label>Para<input name="to" type="email" maxLength={254} required value={to} onChange={(e) => setTo(e.target.value)} /></label>
      <label>Asunto<input name="subject" maxLength={160} required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <label>Mensaje<textarea name="text" maxLength={10000} rows={8} required value={message} onChange={(e) => setMessage(e.target.value)} /></label>
      <button className="adminButton primary" type="submit"><InterfaceIcon name="sent"/>{pending ? 'Enviando…' : 'Enviar correo'}</button>
    </fieldset>
    {error && <p className="adminNotice danger" role="alert">{error}</p>}
  </form>;
}
