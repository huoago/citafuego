'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

export type ContactResult = 'idle' | 'sent' | 'invalid' | 'limited' | 'unavailable';
const schema = z.object({
  name: z.string().trim().max(100),
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  subject: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(2000),
});

export async function submitFeedback(_previous: ContactResult, form: FormData): Promise<ContactResult> {
  const input = schema.safeParse({ name: form.get('name') ?? '', email: form.get('email'), subject: form.get('subject'), message: form.get('message') });
  if (!input.success) return 'invalid';
  try {
    const db = await createClient();
    const { data, error } = await db.rpc('submit_contact_message', {
      p_name: input.data.name, p_email: input.data.email, p_subject: input.data.subject, p_body: input.data.message,
    });
    if (error?.message === 'rate_limited') return 'limited';
    return data?.ok === true && !error ? 'sent' : 'unavailable';
  } catch { return 'unavailable'; }
}
