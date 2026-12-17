import {Preview} from '@/components/showroom/preview';
import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import Link from 'next/link';
import type { Metadata } from 'next';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { publicMetadata } from '@/lib/seo';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { PriceLabel } from '@/components/shop/price-label';
import { SHOP_PRODUCTS, SHOP_CATEGORIES } from '@/lib/shop/catalog';
import { InterfaceTile } from '@/components/interface/tile';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { InteriorIntro } from '@/components/public/interior-intro';
import { PRODUCT_I18N, SHOP_CATEGORY_COPY, SHOP_INTRO, SHOP_TITLE } from '@/lib/shop/i18n';
import { SiteText } from '@/components/site-language';

export const metadata: Metadata = publicMetadata({ title: 'Tienda de productos digitales | CitaFuego Shop', description: 'Productos digitales personalizados: regalos, invitaciones, álbumes, informes astrológicos y material educativo. Descarga o genera al instante.', path: '/shop' });
const icons = { festivos: 'gift', amor: 'heart', eventos: 'calendar', diseno: 'canvas', astro: 'orbit', educacion: 'book' } satisfies Record<string, InterfaceIconName>;
const featuredCategories = SHOP_CATEGORIES.filter(category =>
  SHOP_PRODUCTS.some(product => product.category === category.id && isLaunchSku(product.sku) && hasShopGenerator(product.sku)));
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
  const prices=freeAccess ? {} : await getDigitalPrices();
  return <main className="legalPage publicShowcase editorialDirectory">
    <InteriorIntro title={SHOP_TITLE}
      description={SHOP_INTRO} theme="shop"/>

    <nav className="editorialCategoryNav" aria-label="Categorías de la tienda">
      {featuredCategories.map(category => <Link key={category.id} href={'#' + category.id}>
        <InterfaceIcon name={icons[category.id]}/>
        <SiteText copy={SHOP_CATEGORY_COPY[category.id]}/>
      </Link>)}
    </nav>
    {featuredCategories.map((c) => {
      const items = SHOP_PRODUCTS.filter((p) => p.category === c.id && isLaunchSku(p.sku) && hasShopGenerator(p.sku));
      return <section key={c.id} id={c.id} className="giftsToolMatrix interfaceCategory">
        <h2><SiteText copy={SHOP_CATEGORY_COPY[c.id]}/></h2>
        <div className="interfaceTiles">{items.map((p) => <div key={p.sku}><InterfaceTile href={'/shop/' + p.slug}
          name={PRODUCT_I18N[p.sku] ? <SiteText copy={{es:p.name,en:p.en,...PRODUCT_I18N[p.sku]}}/> : p.name} icon={productIcons[p.sku] ?? icons[c.id]}
          description={p.formats} detail={!freeAccess && (!prices[p.sku]?.active || prices[p.sku].amountMinor <= 0)
            ? <SiteText copy={{es:'No disponible',en:'Unavailable',pt:'Indisponível',zh:'暂未开放'}}/> : p.priceMinor>0 ? <PriceLabel offer={prices[p.sku]} base={p.priceMinor}/> : undefined}/><Preview sku={p.sku}/></div>)}</div>
      </section>;
    })}
  </main>;
}
