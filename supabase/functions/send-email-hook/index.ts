// Supabase Auth "Send Email" hook for CitaFuego.
//
// Replaces the GoTrue mailer with Resend's HTTP API so signup OTP codes,
// magic links and recovery emails are delivered reliably. The hook receives
// the GoTrue SendEmailHookPayload and must respond with the documented
// hook_response shape.
//
// Required secret: RESEND_API_KEY (Resend full-access API key).
//
// Supported email_action_type values:
//   signup / otp      -> 8-digit verification code (mailer_otp_length=8)
//   magiclink         -> one-time sign-in link
//   recovery          -> password reset link
//   invite            -> org invite link
//   email_change / email_change_current -> change confirmation link

type EmailData = {
  token?: string;
  token_hash?: string;
  redirect_to?: string;
  email_action_type?: string;
  site_url?: string;
  token_new?: string;
  token_hash_new?: string;
  user_email?: string;
};

type Payload = {
  user?: {
    id?: string;
    email?: string;
    [k: string]: unknown;
  };
  email_data?: EmailData;
};

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')?.trim() ?? '';
const FROM = 'CitaFuego <onboarding@resend.dev>';

function esc(s: string | undefined | null): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

function buildEmail(data: EmailData): { subject: string; html: string; text: string } | null {
  const action = data.email_action_type ?? '';
  const token = (data.token ?? '').trim();
  const siteUrl = (data.site_url ?? 'https://citafuego.com').replace(/\/$/, '');
  const redirectTo = (data.redirect_to ?? '').trim();

  if (action === 'otp' || action === 'signup') {
    const code = token;
    return {
      subject: `${code} es tu código de verificación`,
      html: `<h2>Tu código de verificación</h2><p>Usa este código para confirmar tu cuenta en CitaFuego:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px;margin:16px 0">${esc(code)}</p><p>El código es de un solo uso y caduca pronto. Si no lo solicitaste, ignora este correo.</p>`,
      text: `Tu código de verificación de CitaFuego: ${code}. Es de un solo uso y caduca pronto. Si no lo solicitaste, ignora este correo.`,
    };
  }
  if (action === 'recovery') {
    const url = `${siteUrl}/auth/confirm?type=recovery&token=${encodeURIComponent(token)}&redirect_to=${encodeURIComponent(redirectTo || siteUrl + '/restablecer-contrasena')}`;
    return {
      subject: 'Restablece tu contraseña',
      html: `<h2>Restablece tu contraseña</h2><p>Sigue este enlace para elegir una nueva contraseña en CitaFuego:</p><p><a href="${esc(url)}">Restablecer contraseña</a></p><p>Si no lo solicitaste, ignora este correo.</p>`,
      text: `Restablece tu contraseña en CitaFuego: ${url}`,
    };
  }
  if (action === 'magiclink' || !action) {
    const url = `${siteUrl}/auth/confirm?type=magiclink&token=${encodeURIComponent(token)}&redirect_to=${encodeURIComponent(redirectTo || siteUrl + '/descubrir')}`;
    return {
      subject: 'Tu enlace de acceso',
      html: `<h2>Tu enlace de acceso</h2><p>Sigue el enlace para iniciar sesión en CitaFuego. Caduca pronto y solo se puede usar una vez.</p><p><a href="${esc(url)}">Iniciar sesión</a></p>`,
      text: `Tu enlace de acceso a CitaFuego: ${url}`,
    };
  }
  if (action === 'invite') {
    const url = `${siteUrl}/auth/confirm?type=invite&token=${encodeURIComponent(token)}&redirect_to=${encodeURIComponent(redirectTo || siteUrl)}`;
    return {
      subject: 'Te han invitado',
      html: `<h2>Te han invitado</h2><p>Acepta la invitación siguiendo este enlace:</p><p><a href="${esc(url)}">Aceptar invitación</a></p>`,
      text: `Acepta la invitación: ${url}`,
    };
  }
  if (action === 'email_change' || action === 'email_change_current') {
    const newToken = (data.token_new ?? '').trim();
    const url = `${siteUrl}/auth/confirm?type=email_change&token=${encodeURIComponent(token)}&token_new=${encodeURIComponent(newToken)}&redirect_to=${encodeURIComponent(redirectTo || siteUrl)}`;
    return {
      subject: 'Confirma tu nuevo correo',
      html: `<h2>Confirma tu nuevo correo</h2><p>Sigue este enlace para confirmar el cambio de correo en CitaFuego:</p><p><a href="${esc(url)}">Confirmar correo</a></p>`,
      text: `Confirma el cambio de correo en CitaFuego: ${url}`,
    };
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if (!RESEND_API_KEY) {
    console.error('RESEND_API_KEY not configured');
    return Response.json({ hook_response: { success: false, error: 'resend_key_missing' } }, { status: 500 });
  }
  let payload: Payload = {};
  try {
    payload = (await req.json()) as Payload;
  } catch {
    return Response.json({ hook_response: { success: false, error: 'invalid_payload' } }, { status: 400 });
  }
  const to = (payload.user?.email ?? payload.email_data?.user_email ?? '').trim();
  const emailData = payload.email_data ?? {};
  const rendered = buildEmail(emailData);
  if (!to || !rendered) {
    console.error('hook missing recipient or unsupported action', JSON.stringify({ to, action: emailData.email_action_type }).slice(0, 300));
    return Response.json({ hook_response: { success: false, error: 'missing_recipient_or_unsupported_action' } }, { status: 400 });
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to: [to],
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    }),
  });
  const resText = await res.text();
  if (!res.ok) {
    console.error('resend send failed', res.status, resText.slice(0, 400));
    return Response.json({ hook_response: { success: false, error: 'resend_send_failed' } }, { status: 502 });
  }
  console.log('email sent via hook to', to.slice(0, 4) + '***');
  return Response.json({ hook_response: { success: true, email_data: { subject: rendered.subject, html: rendered.html, text: rendered.text } } });
});
