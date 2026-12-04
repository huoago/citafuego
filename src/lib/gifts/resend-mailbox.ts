import 'server-only';
import { z } from 'zod';

const address = z.string().email().max(254);
const entry = z.object({
  id: z.string().uuid(), to: z.array(z.string()),
  from: z.string(), subject: z.string().nullish(),
  created_at: z.string(), text: z.string().nullish(),
});
type Entry = z.infer<typeof entry>;

export function mailboxConfig() {
  const key = process.env.CITAFUEGO_MAILBOX_RESEND_KEY?.trim();
  const parsed = address.safeParse(process.env.CITAFUEGO_MAILBOX_ADDRESS?.trim().toLowerCase());
  return key && parsed.success && /@(?:[a-z0-9-]+\.)*citafuego\.com$/i.test(parsed.data)
    ? { key, mailbox: parsed.data } : null;
}

async function provider(path: string, config: NonNullable<ReturnType<typeof mailboxConfig>>, options?: RequestInit) {
  const response = await fetch('https://api.resend.com' + path, {
    ...options, cache: 'no-store', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!response.ok) throw new Error('mailbox_provider_unavailable');
  return response.json() as Promise<unknown>;
}

function emailOnly(value: string) {
  return (value.match(/<([^<>]+)>$/)?.[1] ?? value).trim().toLowerCase();
}

export async function listMailbox(direction: 'inbox'|'sent') {
  const config = mailboxConfig();
  if (!config) return [];
  const path = direction === 'sent' ? '/emails?limit=40' : '/emails/receiving?limit=40&to=' + encodeURIComponent(config.mailbox);
  const list = z.object({ data: z.array(entry) }).parse(await provider(path, config));
  return list.data.filter((email) => belongsToMailbox(email, direction, config.mailbox));
}

function belongsToMailbox(email: Entry, direction: 'inbox'|'sent', mailbox: string) {
  return direction === 'sent' ? emailOnly(email.from) === mailbox : email.to.some((to) => emailOnly(to) === mailbox);
}

export async function readMailbox(id: string, direction: 'inbox'|'sent') {
  const config = mailboxConfig();
  if (!config || !z.string().uuid().safeParse(id).success) return null;
  const path = (direction === 'sent' ? '/emails/' : '/emails/receiving/') + id;
  const email = entry.parse(await provider(path, config));
  return belongsToMailbox(email, direction, config.mailbox) ? email : null;
}

export async function sendMailbox(input: { to: string; subject: string; text: string; key: string }) {
  const config = mailboxConfig();
  if (!config) throw new Error('mailbox_offline');
  const value = z.object({
    to: address, subject: z.string().trim().min(1).max(160).refine((s) => !/[\r\n]/.test(s)),
    text: z.string().trim().min(1).max(10000), key: z.string().uuid(),
  }).parse(input);
  const response = await provider('/emails', config, {
    method: 'POST', headers: { 'Idempotency-Key': 'citafuego-mailbox/' + value.key },
    body: JSON.stringify({ from: config.mailbox, to: [value.to], subject: value.subject, text: value.text }),
  });
  return z.object({ id: z.string().uuid() }).parse(response);
}
