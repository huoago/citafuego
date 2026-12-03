import type { Metadata } from 'next';
import { SantaEventView } from '@/components/gifts/santa/santa-event-view';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic='force-dynamic';

export default async function SantaEventPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  return <SantaEventView slug={slug}/>;
}
