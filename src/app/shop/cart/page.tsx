'use client';
import Link from 'next/link';
import { useShopCartCtx } from '@/lib/shop/cart';
import { formatPEN } from '@/lib/shop/catalog';
import { ShopCheckoutButton } from '@/components/shop/shop-checkout-button';
import { InteriorIntro } from '@/components/public/interior-intro';

export default function CartPage() {
  const cart = useShopCartCtx();
  if (!cart) return null;
  return <main className="legalPage">
    <InteriorIntro theme="shop" title="Tu carrito" back={{href:'/shop',label:'Tienda'}}/>
    {!cart.products.length ? (
      <p>No tienes productos. <Link href="/shop">Ver la tienda</Link>.</p>
    ) : (
      <div className="giftPanel">
        {cart.products.map((p) => <div key={p.sku} className="giftPanel" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div><strong>{p.name}</strong><br/><small>{p.desc}</small></div>
          <div style={{textAlign:'right'}}><b>{formatPEN(p.priceMinor)}</b><br/><button className="ghostButton" onClick={() => cart.remove(p.sku)}>Quitar</button></div>
        </div>)}
        <p className="giftHint"><strong>Total: {cart.totalLabel}</strong> · {cart.products.length} producto(s)</p>
        <ShopCheckoutButton key={cart.products.map(p=>p.sku).sort().join(',')} skus={cart.products.map(p=>p.sku)} amountMinor={cart.totalMinor} />
        <Link className="ctaButton" href="/shop">Seguir comprando</Link>
      </div>
    )}
  </main>;
}
