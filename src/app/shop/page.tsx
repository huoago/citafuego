import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
import type { Metadata } from 'next';
import { giftCheckoutEnabled } from '@/lib/gifts/catalog';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { publicMetadata } from '@/lib/seo';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { PriceLabel } from '@/components/shop/price-label';
import { SHOP_PRODUCTS, SHOP_CATEGORIES } from '@/lib/shop/catalog';
import { InterfaceTile } from '@/components/interface/tile';
import type { InterfaceIconName } from '@/components/interface/icon';
import { InteriorIntro } from '@/components/public/interior-intro';
import { PRODUCT_I18N, SHOP_ASTRO_TITLE, SHOP_TITLE } from '@/lib/shop/i18n';
import { SiteText } from '@/components/site-language';

export const metadata: Metadata = publicMetadata({ title: 'Tienda de productos digitales | CitaFuego Shop', description: 'Productos digitales personalizados: regalos, invitaciones, álbumes, informes astrológicos y material educativo. Descarga o genera al instante.', path: '/shop' });
const icons = { festivos: 'gift', amor: 'heart', eventos: 'calendar', diseno: 'canvas', astro: 'orbit', educacion: 'book' } satisfies Record<string, InterfaceIconName>;
const featuredCategories = [
  ...SHOP_CATEGORIES.filter(category => category.id === 'astro'),
  ...SHOP_CATEGORIES.filter(category => category.id !== 'astro'),
];
const productIcons: Partial<Record<string, InterfaceIconName>> = {
  ASTRO_YEAR_REPORT: 'star',
  ASTRO_BIRTH_CHART: 'orbit',
  ASTRO_COUPLE_REPORT: 'heart',
  ASTRO_TAROT_REPORT: 'cards',
  ASTRO_NUMEROLOGY_REPORT: 'numbers',
  ASTRO_CHINESE_ZODIAC: 'paw',
  ASTRO_BAZI_REPORT: 'pillars',
  ASTRO_FENG_SHUI_REPORT: 'compass',
  ASTRO_ICHING_BOOK: 'hexagram',
  ASTRO_ZI_WEI_REPORT: 'constellation',
  ASTRO_PALM_COMPARISON: 'palm',
  ASTRO_FACE_COMPARISON: 'portrait',
  ASTRO_SELF_DISCOVERY: 'write',
};

export default async function ShopHome(){
  const prices=await getDigitalPrices();
  return <main className="legalPage publicShowcase">
    <InteriorIntro title={SHOP_TITLE}
      description="Regalos personalizados, invitaciones, álbumes, informes y material educativo." theme="shop"/>
    <GiftAdSlot slotKey="shop" showVacancy={false}/>
    <nav className="interfaceTiles interfaceTilesCompact" aria-label="Categorías de la tienda">
      {featuredCategories.map((category) => <InterfaceTile key={category.id} href={'#' + category.id} name={category.id === 'astro' ? <SiteText copy={SHOP_ASTRO_TITLE}/> : category.label} icon={icons[category.id]}/>)}
    </nav>
    {featuredCategories.map((c) => {
      const items = SHOP_PRODUCTS.filter((p) => p.category === c.id);
      return <section key={c.id} id={c.id} className="giftsToolMatrix interfaceCategory">
        <h2>{c.id === 'astro' ? <SiteText copy={SHOP_ASTRO_TITLE}/> : c.label}</h2>
        <div className="interfaceTiles">{items.map((p) => <InterfaceTile key={p.sku} href={'/shop/' + p.slug}
          name={PRODUCT_I18N[p.sku] ? <SiteText copy={{es:p.name,en:p.en,...PRODUCT_I18N[p.sku]}}/> : p.name} icon={productIcons[p.sku] ?? icons[c.id]}
          description={p.formats} detail={!hasShopGenerator(p.sku)&&!giftCheckoutEnabled(p.sku)
            ? <SiteText copy={{es:'En preparación',en:'In preparation',pt:'Em preparação',zh:'准备中'}}/>
            : p.priceMinor>0 ? <PriceLabel offer={prices[p.sku]} base={p.priceMinor}/> : undefined}/>)}</div>
      </section>;
    })}
  </main>;
}
