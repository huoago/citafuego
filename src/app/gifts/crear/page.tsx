import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { GrowthPanel } from '@/components/gifts/growth-panel';
import { createClient } from '@/lib/supabase/server';
import { GiftCreateForm } from '@/components/gifts/gift-create-form';
import type { GiftTemplate } from '@/lib/gifts/client';

export const dynamic='force-dynamic';
export const metadata: Metadata = publicMetadata({
  title: 'Crear un regalo digital gratis | CitaFuego Gifts',
  description: 'Crea tu calendario de Adviento, muro de deseos o caja sorpresa en un minuto. Sin registro. Tus amigos dejan mensajes secretos.',
  path: '/gifts/crear',
});

export default async function CreateGiftPage(){
  const supabase=await createClient();
  const {data}=await supabase.rpc('gift_list_templates');
  const templates=((data as {templates?:GiftTemplate[]}|null)?.templates??[]) as GiftTemplate[];
  return <main className="legalPage">
    <p className="eyebrow">CitaFuego Gifts</p>
    <h1>Crear sorpresa</h1>
    <GiftCreateForm templates={templates}/>
    <p><Link href="/gifts">Volver al centro de regalos</Link></p>
    <GrowthPanel tool="crear"/>
  </main>;
}
