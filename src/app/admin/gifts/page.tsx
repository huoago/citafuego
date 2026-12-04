import type { Metadata } from 'next';
import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';
import { GiftAdminStats } from '@/components/gifts/gift-admin-stats';
import { formatGiftPrice, GIFT_PRODUCTS } from '@/lib/gifts/catalog';
import { PRODUCT_VERSION } from '@/lib/product-version';

export const dynamic='force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'CitaFuego Gifts — Administración' };

export default function AdminGiftsPage(){
  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>CitaFuego Gifts</h1></div>
    <p>Módulo de regalos digitales. Las métricas se cargan bajo demanda y solo incluyen eventos reales; los mensajes privados no se muestran en esta sección.</p>
    <p><Link className="adminButton" href="/admin/gifts/holidays">Gestionar festividades</Link> <Link className="adminButton" href="/admin/gifts/ads">Anuncios (广告招商)</Link> <Link className="adminButton" href="/admin/gifts/messages">Mensajes de contacto</Link></p>
    <p>Versión del producto {PRODUCT_VERSION}</p>
    <p><Link className="adminButton" href="/admin/gifts/ediciones">Ediciones pendientes de la tienda</Link></p>
    <h2>Catálogo en soles</h2>
    <ul>{GIFT_PRODUCTS.map((product) => <li key={product.sku}>{product.name} · {formatGiftPrice(product.amountMinor)}</li>)}</ul>
    <p>Las compras del catálogo están desactivadas. La autorización comercial y el coste real de Suno y Seedance están pendientes de validación.</p>
    <GiftAdminStats/>
  </main>;
}
