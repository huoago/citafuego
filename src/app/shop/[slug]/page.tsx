import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { PriceLabel } from '@/components/shop/price-label';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { shopProductBySlug, SHOP_CATEGORIES } from '@/lib/shop/catalog';
import { giftCheckoutEnabled } from '@/lib/gifts/catalog';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { ShopProductActions } from '@/components/shop/add-to-cart-button';
import { isDesignEdition, isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';
import { InteriorIntro } from '@/components/public/interior-intro';
import { astroProducts, isAstroProduct, viewFreeTool } from '@/lib/astro/report-catalog';
import { SiteText } from '@/components/site-language';
import { AstrologicalSample } from '@/components/astro/astrological-sample';
import { PRODUCT_I18N } from '@/lib/shop/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = shopProductBySlug(slug);
  if (!p) return {};
  return publicMetadata({ title: `${p.name} | CitaFuego Shop`, description: p.desc, path: `/shop/${p.slug}` });
}

export default async function ShopProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = shopProductBySlug(slug);
  if (!p) notFound();
  const cat = SHOP_CATEGORIES.find((c) => c.id === p.category);
  const ready = hasShopGenerator(p.sku);
  const media = isStudioMedia(p.sku);
  const quote=(await getDigitalPrices())[p.sku];
  const price = media ? await studioMediaOffer(p.sku) : quote?.amountMinor ?? p.priceMinor;
  const edition = media || isDesignEdition(p.sku);
  const purchasable = ready && price !== null && price > 0;
  const astro = isAstroProduct(p.sku) ? p.sku : undefined;
  const translation = PRODUCT_I18N[p.sku];

  return <main className="legalPage">
    <InteriorIntro title={translation ? { es:p.name, en:p.en, ...translation } : p.name} description={astro ? astroProducts[astro].summary : p.desc}
      theme={astro ? 'astro' : 'shop'} back={{href:'/shop',label:cat?.label ?? 'Tienda'}}/>
    <div className="adminMetricGrid">
      <div className="adminMetric"><small>Precio</small>{price === null ? <strong>Pendiente</strong> : <PriceLabel offer={quote} base={price}/>}</div>
      <div className="adminMetric"><small>Formato</small><strong>{p.formats}</strong></div>
      <div className="adminMetric"><small>Tipo de entrega</small><strong>{p.delivery === 'instant' ? 'Descarga inmediata' : p.delivery === 'personalized' ? 'Generación personalizada' : p.delivery === 'interactive' ? 'Enlace interactivo' : 'IA'}</strong></div>
    </div>
    {astro && <div className="homeFeatureActions astroProductActions">
      <Link href={astroProducts[astro].tool} className="homeFeaturePrimary"><SiteText copy={viewFreeTool}/></Link>
      <AstrologicalSample product={astro}/>
    </div>}
    <ShopProductActions sku={p.sku} slug={p.slug} canBuy={purchasable} canCart={purchasable && !media}/>
    {giftCheckoutEnabled(p.sku) ? (
      <div className="giftPanel">
        <h2>Compra y entrega</h2>
        <p>Este producto se compra y se entrega desde el panel del regalo. Abre tu calendario y entra en «Administrar» con tu clave para ver la opción de compra y su descarga.</p>
        <Link className="ctaButton" href="/gifts/crear">Crear mi regalo</Link>
      </div>
    ) : ready && price !== null ? (
      <div className="giftPanel">
        <h2>Compra y entrega</h2>
        <p>{edition ? 'Tras la confirmación de Yape podrás encargar y descargar una edición exclusiva desde la orden.'
          : 'Tras la confirmación de Yape podrás abrir el generador y descargar tu archivo desde la orden.'}</p>

      </div>
    ) : (
      <div className="adminNotice warn"><strong>Disponible próximamente.</strong> La compra abrirá cuando la generación y entrega de este producto estén listas.</div>
    )}
    <h2>Uso y licencia</h2>
    <p>Uso personal no comercial. No revender, redistribuir ni reutilizar los archivos para fines comerciales sin autorización.</p>
    <p><Link href="/shop">Volver a la tienda</Link> · <Link href="/reembolsos">Política de pagos y reembolsos</Link></p>
  </main>;
}
