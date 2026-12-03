import type { Metadata } from 'next';
import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';
import { GiftAdminStats } from '@/components/gifts/gift-admin-stats';

export const dynamic='force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'CitaFuego Gifts — Administración' };

export default function AdminGiftsPage(){
  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>CitaFuego Gifts</h1></div>
    <p>Módulo de regalos digitales. Las métricas se cargan bajo demanda y solo incluyen eventos reales; los mensajes privados no se muestran en esta sección.</p>
    <p><Link className="adminButton" href="/admin/gifts/holidays">Gestionar festividades</Link></p>
    <GiftAdminStats/>
  </main>;
}
