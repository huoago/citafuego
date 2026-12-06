import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteText } from '@/components/site-language';
import { ShopCheckoutButton } from '@/components/shop/shop-checkout-button';
import { InteriorIntro } from '@/components/public/interior-intro';
import { SHOP_PRODUCTS,formatPEN,shopProductBySlug } from '@/lib/shop/catalog';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';

export const dynamic='force-dynamic';
export const metadata={ title:'Confirmar pedido | CitaFuego', robots:{index:false,follow:false} };

export default async function CheckoutPage({searchParams}: {searchParams:Promise<{producto?:string|string[];carrito?:string|string[]}>}) {
  const {producto,carrito}=await searchParams;
  const fromCart=typeof carrito==='string';
  const requested=fromCart ? carrito.split(',') : typeof producto==='string' ? [shopProductBySlug(producto)?.sku ?? ''] : [];
  if (!requested.length || requested.length>50 || new Set(requested).size!==requested.length) notFound();
  const lines=await Promise.all(requested.map(async sku=>{
    const product=SHOP_PRODUCTS.find(p=>p.sku===sku);
    if(!product || !hasShopGenerator(sku) || (fromCart && isStudioMedia(sku))) return null;
    const amount=isStudioMedia(sku) ? await studioMediaOffer(sku) : product.priceMinor;
    return amount && amount>0 ? {product,amount} : null;
  }));
  const items=lines.filter(line=>line!==null);
  const total=items.reduce((sum,line)=>sum+line.amount,0);
  return <main className="legalPage">
    <InteriorIntro theme="shop" title={{es:'Confirmar pedido',en:'Review order',pt:'Revisar pedido',zh:'确认订单'}}
      back={{href:fromCart ? '/shop/cart' : '/shop',label:fromCart ? 'Carrito' : 'Tienda'}}/>
    {items.length!==requested.length ? <section className="giftPanel"><p><SiteText copy={{es:'Algún producto ya no está disponible. Revisa la selección.',en:'Some items are unavailable. Review your selection.',pt:'Algum produto está indisponível. Reveja a seleção.',zh:'所选商品中有暂未开放的商品，请返回调整。'}}/></p><Link href={fromCart?'/shop/cart':'/shop'}>Volver</Link></section>
    : <section className="giftPanel">
      <ul className="shopLineList">{items.map(({product,amount})=><li key={product.sku} className="shopLine">
        <Link href={'/shop/'+product.slug}>{product.name}</Link><strong>{formatPEN(amount)}</strong>
      </li>)}</ul>
      <p><strong>Total {formatPEN(total)}</strong></p>
      <p><SiteText copy={{es:'Entrega digital en Mis pedidos al confirmarse el pago.',en:'Digital delivery in My orders after payment is confirmed.',pt:'Entrega digital em Meus pedidos após a confirmação do pagamento.',zh:'支付确认后，商品自动发放到「我的订单」。'}}/></p>
      <ShopCheckoutButton skus={items.map(({product})=>product.sku)} amountMinor={total} fromCart={fromCart}/>
    </section>}
  </main>;
}
