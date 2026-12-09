import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { GiftCreateForm } from '@/components/gifts/gift-create-form';
import type { GiftTemplate } from '@/lib/gifts/client';
import { InteriorIntro } from '@/components/public/interior-intro';

export const dynamic='force-dynamic';
export const metadata: Metadata = publicMetadata({
  title: 'Crear un regalo digital gratis | CitaFuego Gifts',
  description: 'Crea tu calendario de Adviento, muro de deseos o caja sorpresa en un minuto. Sin registro. Tus amigos dejan mensajes secretos.',
  path: '/gifts/crear',
});

export default async function CreateGiftPage({searchParams}: {searchParams: Promise<{tpl?:string | string[]}>}){
  const {tpl}=await searchParams;
  const supabase=await createClient();
  const {data}=await supabase.rpc('gift_list_templates');
  const templates=((data as {templates?:GiftTemplate[]}|null)?.templates??[]) as GiftTemplate[];
  return <main className="legalPage">
    <InteriorIntro theme="gifts" title="Crear sorpresa" description="Elige un calendario, una caja sorpresa o un muro de deseos." back={{href:'/gifts',label:'Regalos'}}/>
    <GiftCreateForm key={typeof tpl === 'string' ? tpl : 'all'} templates={templates} initialTemplateId={typeof tpl === 'string' ? tpl : undefined}/>
    <p><Link href="/gifts">Volver al centro de regalos</Link></p>
  </main>;
}
