'use client';
import Link from 'next/link';
import { useShopCartCtx } from '@/lib/shop/cart';

export function AddToCartButton({ sku }: { sku: string }) {
  const cart = useShopCartCtx();
  if (!cart) return null;
  const inCart = cart.has(sku);
  return <span className="marketingActions" style={{ display: 'inline-flex', gap: '0.5rem' }}>
    <button className="ghostButton" onClick={() => (inCart ? cart.remove(sku) : cart.add(sku))}>{inCart ? 'Quitar del carrito' : 'Añadir al carrito'}</button>
    <Link className="ghostButton" href="/shop/cart">Ver carrito</Link>
  </span>;
}
