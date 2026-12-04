import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { SHOP_PRODUCTS, SHOP_CATEGORIES, formatPEN } from '@/lib/shop/catalog';

export const metadata: Metadata = publicMetadata({ title: 'Tienda de productos digitales | CitaFuego Shop', description: 'Productos digitales personalizados: regalos, invitaciones, álbumes, informes astrológicos y material educativo. Descarga o genera al instante.', path: '/shop' });

export default function ShopHome(){
  return <main className="legalPage">
    <p className="eyebrow">🛍️ CitaFuego Shop · Productos digitales</p>
    <h1>Tienda de productos digitales</h1>
    <p className="giftLead">Regalos digitales personalizados, invitaciones, álbumes, informes culturales y material educativo. Pago con Yape; recibe el archivo o el enlace al completar la compra.</p>
    {SHOP_CATEGORIES.map((c) => {
      const items = SHOP_PRODUCTS.filter((p) => p.category === c.id);
      return <section key={c.id} className="giftsToolMatrix">
        <h2>{c.label} <small className="giftHint">({items.length})</small></h2>
        <div className="giftsToolGrid">{items.map((p) => <Link key={p.sku} className="giftsToolCard" href={`/shop/${p.slug}`}><strong>{p.name}</strong><small>{p.desc}</small><b>{formatPEN(p.priceMinor)}</b></Link>)}</div>
      </section>;
    })}
    <p className="giftHint">60 productos en catálogo. Los marcados con generador ya están listos; el resto se habilita al completar su generación y entrega real.</p>
  </main>;
}
