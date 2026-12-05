'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { readYapeAccounting } from '@/lib/payments/operations';
import { z } from 'zod';

export async function checkPayment(form: FormData) {
  if (!await requireAdmin(['super_admin','finance'])) redirect('/admin/payments');
  const id = z.string().uuid().safeParse(form.get('order'));
  const days = z.enum(['30','90','365']).safeParse(form.get('days'));
  const target = '/admin/payments/operations?days=' + (days.success?days.data:'30');
  let result='unavailable';
  if (id.success) {
    try {result=await readYapeAccounting(id.data);} catch {result='unavailable';}
  }
  redirect(`${target}&check=${result}`);
}
