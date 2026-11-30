import { redirect } from 'next/navigation';

export default function BoostsAdminRedirect() {
  redirect('/admin/revenue');
}
