import type { Metadata } from 'next';
import { GiftShareView } from '@/components/gifts/gift-share-view';

// Private share pages must never be indexed: the gift content is user-private.
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic='force-dynamic';

export default async function GiftSharePage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  return <GiftShareView slug={slug}/>;
}
