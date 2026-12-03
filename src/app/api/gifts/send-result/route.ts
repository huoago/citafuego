import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendEmail, mailConfigured } from '@/lib/mail/send';

export const dynamic = 'force-dynamic';

const schema = z.object({
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(120),
  text: z.string().min(1).max(4000),
});

// Send a gift/tool result to the user's email (Navidapp-style). Rate-limited
// and sanitized: only plain text is accepted from the client.
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'invalid_origin' }, { status: 403 });
  if (!mailConfigured()) return NextResponse.json({ error: 'email_not_configured' }, { status: 503 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  try {
    await sendEmail({ to: input.data.email, subject: input.data.subject, text: input.data.text });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = String((e as Error).message);
    if (msg.startsWith('email_not_configured')) return NextResponse.json({ error: 'email_not_configured' }, { status: 503 });
    return NextResponse.json({ error: 'email_send_failed' }, { status: 502 });
  }
}
