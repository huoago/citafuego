import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { SHOP_PRODUCTS, SHOP_CATEGORIES, formatPEN } from '@/lib/shop/catalog';
import { InterfaceTile } from '@/components/interface/tile';
import type { InterfaceIconName } from '@/components/interface/icon';

export const metadata: Metadata = publicMetadata({ title: 'Tienda de productos digitales | CitaFuego Shop', description: 'Productos digitales personalizados: regalos, invitaciones, álbumes, informes astrológicos y material educativo. Descarga o genera al instante.', path: '/shop' });
const icons = { festivos: 'gift', amor: 'heart', eventos: 'calendar', diseno: 'canvas', astro: 'star', educacion: 'book' } satisfies Record<string, InterfaceIconName>;

export default function ShopHome(){
  return <main className="legalPage publicShowcase">
    <h1>Tienda de productos digitales</h1>
    <p className="giftLead">Regalos personalizados, invitaciones, álbumes y material educativo.</p>
    <nav className="interfaceTiles interfaceTilesCompact" aria-label="Categorías de la tienda">
      {SHOP_CATEGORIES.map((category) => <InterfaceTile key={category.id} href={'#' + category.id} name={category.label} icon={icons[category.id]}/>)}
    </nav>
    {SHOP_CATEGORIES.map((c) => {
      const items = SHOP_PRODUCTS.filter((p) => p.category === c.id);
      return <section key={c.id} id={c.id} className="giftsToolMatrix interfaceCategory">
        <h2>{c.label}</h2>
        <div className="interfaceTiles">{items.map((p) => <InterfaceTile key={p.sku} href={'/shop/' + p.slug}
          name={p.name} icon={icons[c.id]} description={p.formats} detail={p.priceMinor > 0 ? formatPEN(p.priceMinor) : undefined}/>)}</div>
      </section>;
    })}
  </main>;
}
