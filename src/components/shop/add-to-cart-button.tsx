'use client';
import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { useShopCartCtx } from '@/lib/shop/cart';

export function AddToCartButton({sku}: {sku:string}) {
  const cart=useShopCartCtx();
  if (!cart) return null;
  const inCart=cart.has(sku);
  return <button type="button" className="ghostButton" aria-pressed={inCart}
    onClick={()=>inCart ? cart.remove(sku) : cart.add(sku)}>
    <SiteText copy={inCart ? {es:'Quitar del carrito',en:'Remove from cart',pt:'Tirar do carrinho',zh:'移出购物车'}
      : {es:'Añadir al carrito',en:'Add to cart',pt:'Adicionar ao carrinho',zh:'加入购物车'}}/>
  </button>;
}

export function ShopProductActions({sku,slug,canCart,canBuy}: {sku:string;slug:string;canCart:boolean;canBuy:boolean}) {
  const cart=useShopCartCtx();
  if (!cart) return null;
  const favorite=cart.hasFavorite(sku);
  return <div className="marketingActions shopProductActions">
    {canBuy && <Link className="ctaButton" href={'/shop/checkout?producto='+slug}>
      <SiteText copy={{es:'Comprar ahora',en:'Buy now',pt:'Comprar agora',zh:'立即购买'}}/>
    </Link>}
    {canCart && <AddToCartButton sku={sku}/>}
    <button type="button" className="ghostButton" aria-pressed={favorite} onClick={()=>cart.toggleFavorite(sku)}>
      <SiteText copy={favorite ? {es:'Quitar de favoritos',en:'Remove from favorites',pt:'Tirar dos favoritos',zh:'取消收藏'}
        : {es:'Guardar en favoritos',en:'Save to favorites',pt:'Guardar nos favoritos',zh:'收藏商品'}}/>
    </button>
  </div>;
}
