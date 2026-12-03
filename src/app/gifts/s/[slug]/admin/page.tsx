import type { Metadata } from 'next';
import { GiftAdminView } from '@/components/gifts/gift-admin-view';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic='force-dynamic';

export default async function GiftAdminPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  return <GiftAdminView slug={slug}/>;
}
