import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteText } from '@/components/site-language';
import { HostedCheckout } from '@/components/shop/hosted-checkout';
import { noShopPaymentsCopy, shopPaymentOptions } from '@/lib/shop/payment-options';
import { ShopCheckoutButton } from '@/components/shop/shop-checkout-button';
import { InteriorIntro } from '@/components/public/interior-intro';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { PriceLabel } from '@/components/shop/price-label';
import { SHOP_PRODUCTS,formatPEN,shopProductBySlug } from '@/lib/shop/catalog';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { isStudioMedia } from '@/lib/shop/studio-products';
import { studioMediaOffer } from '@/lib/shop/studio-media';

export const dynamic='force-dynamic';
export const metadata={ title:'Confirmar pedido | CitaFuego', robots:{index:false,follow:false} };

export default async function CheckoutPage({searchParams}: {searchParams:Promise<{producto?:string|string[];carrito?:string|string[]}>}) {
  const {producto,carrito}=await searchParams;
  if (freeAccess) {
    const product = typeof producto === 'string' ? shopProductBySlug(producto) : undefined;
    redirect(product ? '/shop/' + product.slug : '/shop');
  }
  const fromCart=typeof carrito==='string';
  const requested=fromCart ? carrito.split(',') : typeof producto==='string' ? [shopProductBySlug(producto)?.sku ?? ''] : [];
  if (!requested.length || requested.length>50 || new Set(requested).size!==requested.length) notFound();
  const prices=await getDigitalPrices();
  const lines=await Promise.all(requested.map(async sku=>{
    const product=SHOP_PRODUCTS.find(p=>p.sku===sku);
    if(!product || !isLaunchSku(sku) || !hasShopGenerator(sku) || (fromCart && isStudioMedia(sku))) return null;
    const quote=prices[sku];
    const amount=isStudioMedia(sku) ? await studioMediaOffer(sku) : quote?.amountMinor ?? product.priceMinor;
    return amount && amount>0 && quote?.active !== false ? {product,amount,quote} : null;
  }));
  const items=lines.filter(line=>line!==null);
  const total=items.reduce((sum,line)=>sum+line.amount,0);
  const saleSkus=items.map(({product})=>product.sku);
  const { mercadoPago, paypal, yape } = await shopPaymentOptions(items.length === requested.length ? saleSkus : [], total);
  const canPay = mercadoPago || Boolean(paypal) || yape;
  return <main className="legalPage">
    <InteriorIntro theme="shop" title={{es:'Confirmar pedido',en:'Review order',pt:'Revisar pedido',zh:'确认订单'}}
      back={{href:fromCart ? '/shop/cart' : '/shop',label:fromCart ? 'Carrito' : 'Tienda'}}/>
    {items.length!==requested.length ? <section className="giftPanel"><p><SiteText copy={{es:'Algún producto ya no está disponible. Revisa la selección.',en:'Some items are unavailable. Review your selection.',pt:'Algum produto está indisponível. Reveja a seleção.',zh:'所选商品中有暂未开放的商品，请返回调整。'}}/></p><Link href={fromCart?'/shop/cart':'/shop'}>Volver</Link></section>
    : <section className="giftPanel">
      <ul className="shopLineList">{items.map(({product,amount,quote})=><li key={product.sku} className="shopLine">
        <Link href={'/shop/'+product.slug}>{product.name}</Link><PriceLabel offer={quote} base={amount}/>
      </li>)}</ul>
      <p><strong>Total {formatPEN(total)}</strong></p>
      {canPay ? <p><SiteText copy={{es:'Entrega digital en Mis pedidos al confirmarse el pago.',en:'Digital delivery in My orders after payment is confirmed.',pt:'Entrega digital em Meus pedidos após a confirmação do pagamento.',zh:'支付确认后，商品自动发放到「我的订单」。'}}/></p> : <p role="status"><SiteText copy={noShopPaymentsCopy}/></p>}
      {mercadoPago&&<HostedCheckout skus={saleSkus} amountMinor={total} provider="mercadopago"/>}
      {paypal&&<HostedCheckout skus={saleSkus} amountMinor={paypal} provider="paypal"/>}
      {yape && <ShopCheckoutButton skus={saleSkus} amountMinor={total} fromCart={fromCart} alternativeAvailable={mercadoPago||!!paypal}/>}
    </section>}
  </main>;
}
