import { redirect } from 'next/navigation';

// External contact channels (WhatsApp numbers) are closed in the showcase
// product. The settings page redirects so legacy links cannot reopen them.
export default function WhatsAppSettingsPage(){
  redirect('/perfil');
}
