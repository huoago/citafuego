import {Preview} from '@/components/showroom/preview';
import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { FreeStudioDesign } from '@/components/shop/free-studio-design';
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
import { findPurchasedEdition } from '@/lib/shop/ownership';
import { PurchasedEdition } from '@/components/shop/purchased-edition';
import { SiteText } from '@/components/site-language';
import { InteriorIntro } from '@/components/public/interior-intro';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title:'Descarga tu producto | CitaFuego Shop',
  robots:{index:false, follow:false},
};

const orderCredentials = z.object({order:z.string().uuid(), session:z.string().uuid()});

export default async function ShopDownloadPage({ params, searchParams }: {
  params: Promise<{slug:string}>;
  searchParams: Promise<{orden?:string | string[]}>;
}) {
  const [{slug}, {orden}, cookieStore] = await Promise.all([params, searchParams, cookies()]);
  const product = shopProductBySlug(slug);
  if (!product || !hasShopGenerator(product.sku)) notFound();

  const freeAccess = shopFreeAccess || !isLaunchSku(product.sku);
  const credentials = orderCredentials.safeParse({order:orden,session:cookieStore.get(SHOP_BUYER_COOKIE)?.value});
  let edition: string | undefined;
  if (credentials.success) {
    try {
      edition = await findPurchasedEdition(createServiceClient(),credentials.data.order,credentials.data.session,product.sku) ?? undefined;
    } catch {}
  }

  return <main className="legalPage compactInterior"><Preview sku={product.sku}/>
    <InteriorIntro title={product.name} theme="shop" back={{href:`/shop/${product.slug}`,label:'Volver al producto'}}/>
    {edition && credentials.success ? (
      <section className="giftPanel">
        <h2>Personaliza y descarga tu compra</h2>
        <p>Número de edición <code>{edition}</code> · <Link href={'/shop/verify?n='+edition}>Verificar edición</Link></p>
        {isAstroProduct(product.sku) && <p><SiteText copy={{es:'La primera generación conserva los datos y el PDF de este número de edición.',
          en:'The first generation saves the inputs and PDF under this edition number.',
          pt:'A primeira geração guarda os dados e o PDF desta edição.',
          zh:'首次生成后，本次报告和 PDF 将与该收藏编号绑定，可重复下载。'}}/></p>}
        <PurchasedEdition edition={edition}>
        {(isDesignEdition(product.sku) || isStudioMedia(product.sku))
          ? <StudioEditionForm order={credentials.data.order} sku={product.sku}/>
          : isAstroProduct(product.sku)
            ? <PurchasedAstroReport product={product.sku} order={credentials.data.order}/>
            : <ShopProductGenerator sku={product.sku}/>}
        </PurchasedEdition>
      </section>
    ) : freeAccess && !isStudioMedia(product.sku) ? (
      <section className="giftPanel">
        <h2>Personaliza y descarga gratis</h2>
        {isDesignEdition(product.sku) ? <FreeStudioDesign sku={product.sku}/>
          : isAstroProduct(product.sku) ? <PurchasedAstroReport product={product.sku}/>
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
