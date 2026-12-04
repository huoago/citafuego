'use client';
import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { SHOP_PRODUCTS, formatPEN, type ShopProduct } from '@/lib/shop/catalog';

type CartItem = { sku: string };
type CartState = { items: CartItem[] };

const KEY = 'cf-shop-cart';
const EMPTY_CART = '{"items":[]}';

function storedCart() {
  try { return localStorage.getItem(KEY) ?? EMPTY_CART; } catch { return EMPTY_CART; }
}

function parseCart(raw: string): CartState {
  try {
    const cart = JSON.parse(raw) as { items?: unknown };
    if (Array.isArray(cart?.items)) {
      return { items: cart.items.filter((entry): entry is CartItem => typeof entry?.sku === 'string') };
    }
  } catch {}
  return { items: [] };
}

function subscribe(onChange: () => void) {
  function storageChanged(event: StorageEvent) {
    if (!event.key || event.key === KEY) onChange();
  }
  window.addEventListener('storage', storageChanged);
  window.addEventListener(KEY, onChange);
  return () => {
    window.removeEventListener('storage', storageChanged);
    window.removeEventListener(KEY, onChange);
  };
}

export function useShopCart() {
  const state = parseCart(useSyncExternalStore(subscribe, storedCart, () => EMPTY_CART));
  function update(change: (cart: CartState) => CartState) {
    try {
      localStorage.setItem(KEY, JSON.stringify(change(parseCart(storedCart()))));
      window.dispatchEvent(new Event(KEY));
    } catch {}
  }
  const add = (sku: string) => update(cart => ({ items: [...cart.items.filter((i) => i.sku !== sku), { sku }] }));
  const remove = (sku: string) => update(cart => ({ items: cart.items.filter((i) => i.sku !== sku) }));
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
