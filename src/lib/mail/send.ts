import 'server-only';

// Email delivery via Resend HTTP API. Reads RESEND_API_KEY from the
// environment (set in Vercel). Returns an explicit error when not configured.
export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(opts: { to: string; subject: string; text: string; html?: string }): Promise<void> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new Error('email_not_configured');
  const from = process.env.RESEND_FROM?.trim() || 'CitaFuego <no-reply@citafuego.com>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      text: opts.text,
      ...(opts.html ? { html: opts.html } : {}),
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`email_send_failed:${res.status}:${body.slice(0, 120)}`);
  }
}
