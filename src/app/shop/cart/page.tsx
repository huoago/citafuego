'use client';
import Link from 'next/link';
import { ShopCartProvider, useShopCartCtx } from '@/lib/shop/cart';
import { formatPEN } from '@/lib/shop/catalog';

function CartContent() {
  const cart = useShopCartCtx();
  if (!cart) return null;
  return <main className="legalPage">
    <p className="eyebrow">🛒 CitaFuego Shop · Carrito</p>
    <h1>Tu carrito</h1>
    {!cart.products.length ? (
      <p>No tienes productos. <Link href="/shop">Ver la tienda</Link>.</p>
    ) : (
      <div className="giftPanel">
        {cart.products.map((p) => <div key={p.sku} className="giftPanel" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div><strong>{p.name}</strong><br/><small>{p.desc}</small></div>
          <div style={{textAlign:'right'}}><b>{formatPEN(p.priceMinor)}</b><br/><button className="ghostButton" onClick={() => cart.remove(p.sku)}>Quitar</button></div>
        </div>)}
        <p className="giftHint"><strong>Total: {cart.totalLabel}</strong> · {cart.products.length} producto(s)</p>
        <p className="giftHint">La compra combinada (un solo pago Yape para todo el carrito) se habilita en la próxima actualización. Por ahora, compra cada producto desde su página.</p>
        <Link className="ctaButton" href="/shop">Seguir comprando</Link>
      </div>
    )}
  </main>;
}

export default function CartPage() {
  return <ShopCartProvider><CartContent /></ShopCartProvider>;
}
