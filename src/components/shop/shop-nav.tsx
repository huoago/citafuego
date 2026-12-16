'use client';
import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import { SiteNavLink } from '@/components/site-language';
import { useShopCartCtx } from '@/lib/shop/cart';

export function ShopNav() {
  const cart=useShopCartCtx();
  const count=(size:number)=>size ? ` (${size})` : '';
  const bag=count(cart?.products.length ?? 0);
  const favorites=count(cart?.favorites.length ?? 0);
  return <nav aria-label="Tienda CitaFuego" className="shopNav marketingActions">
    <SiteNavLink href="/shop" icon="bag" copy={{es:'Tienda',en:'Shop',pt:'Loja',zh:'商城'}}/>
    {(!freeAccess || bag) && <SiteNavLink href="/shop/cart" icon="cart" copy={{es:'Carrito'+bag,en:'Cart'+bag,pt:'Carrinho'+bag,zh:'购物车'+bag}}/>}
    <SiteNavLink href="/shop/favorites" icon="heart" copy={{es:'Favoritos'+favorites,en:'Favorites'+favorites,pt:'Favoritos'+favorites,zh:'商品收藏'+favorites}}/>
    <SiteNavLink href="/shop/orders" icon="file" copy={{es:'Mis pedidos',en:'My orders',pt:'Meus pedidos',zh:'我的订单'}}/>
  </nav>;
}
