import {Preview} from '@/components/showroom/preview';
import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { DigitalPlanner } from '@/components/shop/planner-tools';
import { PriceLabel } from '@/components/shop/price-label';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { shopProductBySlug, SHOP_CATEGORIES } from '@/lib/shop/catalog';
import { freeGiftUrl, giftCheckoutEnabled } from '@/lib/gifts/catalog';
import { getGiftCheckoutConfiguration } from '@/lib/gifts/sales';
import { giftPriceOffers } from '@/lib/gifts/price-offers';
import { noShopPaymentsCopy, shopPaymentOptions } from '@/lib/shop/payment-options';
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
  return publicMetadata({ title: `${p.name} | CitaFuego Shop`, description: p.desc, path: `/shop/${p.slug}`, image: `/og?title=${encodeURIComponent(p.name)}&subtitle=${encodeURIComponent(p.desc)}` });
}

export default async function ShopProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = shopProductBySlug(slug);
  if (!p) notFound();
  const freeAccess = shopFreeAccess || !isLaunchSku(p.sku);
  const cat = SHOP_CATEGORIES.find((c) => c.id === p.category);
  const ready = hasShopGenerator(p.sku);
  const media = isStudioMedia(p.sku);
  const freeGift = freeGiftUrl(p.sku);
  const freeDownload = ready && !media;
  const quote=freeAccess ? undefined : (await getDigitalPrices())[p.sku];
  const price = media ? (freeAccess ? null : await studioMediaOffer(p.sku)) : freeAccess ? p.priceMinor : quote?.active && quote.amountMinor > 0 ? quote.amountMinor : null;
  const edition = media || isDesignEdition(p.sku);
  const listable = !freeAccess && ready && price !== null && price > 0 && (media || quote?.active === true);
  const payment = listable ? await shopPaymentOptions([p.sku], price) : null;
  const purchasable = !!(payment?.mercadoPago || payment?.paypal || payment?.yape);
  const gift = giftCheckoutEnabled(p.sku);
  const giftAvailable = !freeAccess && gift && await Promise.all([getGiftCheckoutConfiguration(), giftPriceOffers()])
    .then(([config, offers]) => !!config?.live && offers.some(offer => offer.sku === p.sku && offer.sellable))
    .catch(() => false);
  const astro = isAstroProduct(p.sku) ? p.sku : undefined;
  const translation = PRODUCT_I18N[p.sku];

  const schema = {
    '@context':'https://schema.org','@type':'Product',sku:p.sku,name:p.name,description:p.desc,
    image:'https://citafuego.com/samples/'+p.sku+'.webp',
    url:'https://citafuego.com/shop/'+p.slug,brand:{'@type':'Brand',name:'CitaFuego'},
    ...(price && (payment?.mercadoPago || payment?.yape) ? {
      offers:{'@type':'Offer',priceCurrency:'PEN',price:(price/100).toFixed(2),url:'https://citafuego.com/shop/'+p.slug}
    } : {}),
  };
  return <main className="legalPage">
    {isLaunchSku(p.sku) && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>}
    <InteriorIntro title={translation ? { es:p.name, en:p.en, ...translation } : p.name} description={astro ? astroProducts[astro].summary : p.desc}
      theme={astro ? 'astro' : 'shop'} back={{href:'/shop',label:cat?.label ?? 'Tienda'}}/>
    {isLaunchSku(p.sku) && <details className="giftPanel">
      <summary><SiteText copy={{es:'Ver una página de muestra',en:'View a sample page',pt:'Ver uma página de exemplo',zh:'查看实际样张'}}/></summary>
      <Image src={'/samples/'+p.sku+'.webp'} width={480} height={680} unoptimized alt={p.name}
        style={{maxWidth:'100%',height:'auto',display:'block',margin:'1rem auto',boxShadow:'0 5px 20px #33281d22'}}/>
    </details>}
    <Preview sku={p.sku} canBuy={purchasable} price={price??undefined}/>
    <div className="adminMetricGrid">
      <div className="adminMetric"><small>Precio</small>{(freeAccess && !freeDownload && !freeGift) || price === null ? <strong>En preparación</strong> : <PriceLabel offer={quote} base={price} free={freeAccess}/>}</div>
      <div className="adminMetric"><small>Formato</small><strong>{p.formats}</strong></div>
      <div className="adminMetric"><small>Tipo de entrega</small><strong>{p.delivery === 'instant' ? 'Descarga inmediata' : p.delivery === 'personalized' ? 'Generación personalizada' : p.delivery === 'interactive' ? 'Enlace interactivo' : 'IA'}</strong></div>
    </div>
    {astro && <p><SiteText copy={{es:'Astrología solo para entretenimiento y reflexión personal.',en:'Astrology for entertainment and reflection only.',pt:'Astrologia apenas para entretenimento e reflexão.',zh:'占星仅供娱乐与自我探索。'}}/></p>}
    {astro && <div className="homeFeatureActions astroProductActions">
      <Link href={astroProducts[astro].tool} className="homeFeaturePrimary"><SiteText copy={viewFreeTool}/></Link>
      <AstrologicalSample product={astro}/>
    </div>}
    {(p.sku === 'DESIGN_DIGITAL_PLANNER' || p.sku === 'DESIGN_CUSTOM_CALENDAR') && <section className="giftPanel">
      <h2>Muestra imprimible</h2>
      <DigitalPlanner calendar={p.sku === 'DESIGN_CUSTOM_CALENDAR'} sample/>
    </section>}
    <ShopProductActions sku={p.sku} slug={p.slug} canBuy={purchasable} canCart={purchasable && !media}/>
    {freeAccess ? (
      <section className="giftPanel">
        {freeGift ? <Link className="ctaButton" href={freeGift}>Usar regalo gratis</Link>
          : astro ? <Link className="ctaButton" href={astroProducts[astro].tool}>Generar informe completo gratis</Link>
          : freeDownload ? <Link className="ctaButton" href={`/shop/${p.slug}/descarga`}>Personalizar y descargar gratis</Link>
          : media ? <><p>Este encargo de CitaFuego está en preparación.</p><Link className="ctaButton" href="/ai">Explorar generadores de IA gratis</Link></>
          : <p>Este producto está en preparación.</p>}
      </section>
    ) : gift ? (
      <div className="giftPanel">
        <h2>Compra y entrega</h2>
        <p>Este complemento se aplica a un regalo desde su panel de administración. Entra en «Administrar» con tu clave para ver las opciones de ese regalo.</p>
        {giftAvailable ? <Link className="ctaButton" href="/gifts/crear">Crear mi regalo</Link> : <p><SiteText copy={noShopPaymentsCopy}/></p>}
      </div>
    ) : ready && price !== null ? (
      <div className="giftPanel">
        <h2>Compra y entrega</h2>
        {purchasable ? <p>{edition ? 'Tras confirmarse el pago podrás encargar y descargar una edición exclusiva desde la orden.'
          : 'Tras confirmarse el pago podrás abrir el generador y descargar tu archivo desde la orden.'}</p> : <p role="status"><SiteText copy={noShopPaymentsCopy}/></p>}

      </div>
    ) : (
      <div className="adminNotice warn"><strong>Disponible próximamente.</strong> La compra abrirá cuando la generación y entrega de este producto estén listas.</div>
    )}
    <p><Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link> · <Link href="/shop/orders">Mis pedidos</Link></p>
    <h2>Uso y licencia</h2>
    <p>Uso personal no comercial. No revender, redistribuir ni reutilizar los archivos para fines comerciales sin autorización.</p>
    <p><Link href="/shop">Volver a la tienda</Link> · <Link href="/reembolsos">Política de pagos y reembolsos</Link></p>
  </main>;
}
