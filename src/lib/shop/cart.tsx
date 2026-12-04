'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { SHOP_PRODUCTS, formatPEN, type ShopProduct } from '@/lib/shop/catalog';

type CartItem = { sku: string };
type CartState = { items: CartItem[] };

const KEY = 'cf-shop-cart';

function load(): CartState {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch {}
  return { items: [] };
}

export function useShopCart() {
  const [state, setState] = useState<CartState>(() => { try { return load(); } catch { return { items: [] }; } });
  function save(s: CartState) { setState(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
  const add = (sku: string) => save({ items: [...state.items.filter((i) => i.sku !== sku), { sku }] });
  const remove = (sku: string) => save({ items: state.items.filter((i) => i.sku !== sku) });
  const has = (sku: string) => state.items.some((i) => i.sku === sku);
  const products = state.items.map((i) => SHOP_PRODUCTS.find((p) => p.sku === i.sku)).filter((p): p is ShopProduct => Boolean(p));
  const totalMinor = products.reduce((s, p) => s + p.priceMinor, 0);
  return { items: state.items, products, totalMinor, totalLabel: formatPEN(totalMinor), add, remove, has };
}

const Ctx = createContext<ReturnType<typeof useShopCart> | null>(null);
export function ShopCartProvider({ children }: { children: ReactNode }) {
  const cart = useShopCart();
  return <Ctx.Provider value={cart}>{children}</Ctx.Provider>;
}
export function useShopCartCtx() { return useContext(Ctx); }
