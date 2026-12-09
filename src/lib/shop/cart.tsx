'use client';
import { createContext,useContext,useSyncExternalStore,type ReactNode } from 'react';
import { SHOP_PRODUCTS,formatPEN,type ShopProduct } from '@/lib/shop/catalog';

import { trackMerchantEvent } from '@/lib/analytics/merchant-client';
import type { DigitalPrices } from './prices';

type CartItem = { sku:string; selected:boolean };
type Shelf = { items:CartItem[]; favorites:string[] };
const key='cf-shop-cart';
const empty='{"items":[],"favorites":[]}';
const isSKU=(value:unknown): value is string=>typeof value==='string' && SHOP_PRODUCTS.some(p=>p.sku===value);

function stored() {
  try { return localStorage.getItem(key) ?? empty; } catch { return empty; }
}

function parse(raw:string):Shelf {
  try {
    const data=JSON.parse(raw) as Partial<Shelf> | null;
    const lines=new Map<string,CartItem>();
    if (Array.isArray(data?.items)) for (const item of data.items) {
      if (isSKU(item?.sku)) lines.set(item.sku,{sku:item.sku,selected:item.selected!==false});
    }
    return {items:[...lines.values()],favorites:Array.isArray(data?.favorites) ? [...new Set(data.favorites.filter(isSKU))] : []};
  } catch { return {items:[],favorites:[]}; }
}

function subscribe(onChange:()=>void) {
  const storageChanged=(event:StorageEvent)=>{ if (!event.key || event.key===key) onChange(); };
  window.addEventListener('storage',storageChanged);
  window.addEventListener(key,onChange);
  return ()=>{window.removeEventListener('storage',storageChanged);window.removeEventListener(key,onChange);};
}

function productList(skus: string[], prices:DigitalPrices) {
  return skus.map(sku=>SHOP_PRODUCTS.find(p=>p.sku===sku)).filter((p):p is ShopProduct=>Boolean(p))
    .map(product=>({...product,priceMinor:prices[product.sku]?.amountMinor ?? product.priceMinor}));
}

function update(change:(state:Shelf)=>Shelf) {
  try { localStorage.setItem(key,JSON.stringify(change(parse(stored()))));window.dispatchEvent(new Event(key)); } catch {}
}

export function useShopCart(prices:DigitalPrices) {
  const state=parse(useSyncExternalStore(subscribe,stored,()=>empty));
  const products=productList(state.items.map(item=>item.sku),prices);
  const selected=productList(state.items.filter(item=>item.selected).map(item=>item.sku),prices);
  const totalMinor=selected.reduce((total,product)=>total+product.priceMinor,0);
  function add(sku:string) {
    if (parse(stored()).items.some(item=>item.sku===sku)) return;
    update(old=>({...old,items:[...old.items,{sku,selected:true}]}));
    trackMerchantEvent('cart',sku);
  }
  function remove(sku:string) { removePurchased([sku]); }
  function removePurchased(skus:string[]) {
    update(old=>({...old,items:old.items.filter(item=>!skus.includes(item.sku))}));
  }
  function select(sku:string,selected:boolean) {
    update(old=>({...old,items:old.items.map(item=>item.sku===sku ? {...item,selected} : item)}));
  }
  function selectAll(selected:boolean) { update(old=>({...old,items:old.items.map(item=>({...item,selected}))})); }
  function toggleFavorite(sku:string) {
    update(old=>({...old,favorites:old.favorites.includes(sku) ? old.favorites.filter(id=>id!==sku) : [...old.favorites,sku]}));
  }
  function saveForLater(sku:string) {
    update(old=>({...old,items:old.items.filter(item=>item.sku!==sku),favorites:[...new Set([...old.favorites,sku])]}));
  }
  return { products,selected,favorites:productList(state.favorites,prices),prices,totalMinor,totalLabel:formatPEN(totalMinor),
    add,remove,removePurchased,select,selectAll,toggleFavorite,saveForLater,
    has:(sku:string)=>state.items.some(item=>item.sku===sku),
    hasFavorite:(sku:string)=>state.favorites.includes(sku),
  };
}

const Ctx=createContext<ReturnType<typeof useShopCart> | null>(null);
export function ShopCartProvider({children,prices}: {children:ReactNode;prices:DigitalPrices}) {
  const cart=useShopCart(prices);
  return <Ctx.Provider value={cart}>{children}</Ctx.Provider>;
}
export function useShopCartCtx() { return useContext(Ctx); }
