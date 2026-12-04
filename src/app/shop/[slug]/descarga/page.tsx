import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ShopProductGenerator } from '@/components/shop/shop-product-generator';
import { StudioEditionForm } from '@/components/shop/studio-edition';
import { shopProductBySlug } from '@/lib/shop/catalog';
import { hasShopGenerator, SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';
import { isDesignEdition, isStudioMedia } from '@/lib/shop/studio-products';
import { createServiceClient } from '@/lib/supabase/service';
import { isAstroProduct } from '@/lib/astro/report-catalog';
import { PurchasedAstroReport } from '@/components/astro/purchased-report';
import { InteriorIntro } from '@/components/public/interior-intro';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title:'Descarga de tu compra | CitaFuego Shop',
  robots:{index:false, follow:false},
};

const orderCredentials = z.object({order:z.string().uuid(), session:z.string().uuid()});
const orderStatus = z.object({status:z.literal('captured'), entitlements:z.array(z.string())});

export default async function ShopDownloadPage({ params, searchParams }: {
  params: Promise<{slug:string}>;
  searchParams: Promise<{orden?:string | string[]}>;
}) {
  const [{slug}, {orden}, cookieStore] = await Promise.all([params, searchParams, cookies()]);
  const product = shopProductBySlug(slug);
  if (!product || !hasShopGenerator(product.sku)) notFound();

  const credentials = orderCredentials.safeParse({order:orden,session:cookieStore.get(SHOP_BUYER_COOKIE)?.value});
  let entitled = false;
  if (credentials.success) {
    try {
      const {data, error} = await createServiceClient().rpc('shop_get_order_status',{
        p_order:credentials.data.order, p_session:credentials.data.session,
      });
      const receipt = orderStatus.safeParse(data);
      entitled = !error && receipt.success && receipt.data.entitlements.includes(product.sku);
    } catch {}
  }

  return <main className="legalPage compactInterior">
    <InteriorIntro title={product.name} theme="shop" back={{href:`/shop/${product.slug}`,label:'Volver al producto'}}/>
    {entitled ? (
      <section className="giftPanel">
        <h2>Personaliza y descarga tu compra</h2>
        {(isDesignEdition(product.sku) || isStudioMedia(product.sku)) && credentials.success
          ? <StudioEditionForm order={credentials.data.order} sku={product.sku}/>
          : isAstroProduct(product.sku) && credentials.success
            ? <PurchasedAstroReport product={product.sku} edition={credentials.data.order}/>
            : <ShopProductGenerator sku={product.sku}/>}
      </section>
    ) : (
      <section className="giftPanel">
        <p>Consulta la orden en el navegador donde realizaste la compra para verificar el acceso a este archivo.</p>
        <Link href={'/shop/'+product.slug}>Volver al producto</Link>
        {' · '}<Link href="/shop/cart">Abrir el carrito</Link>
      </section>
    )}
  </main>;
}
