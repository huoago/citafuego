'use client';
import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { useShopCartCtx } from '@/lib/shop/cart';
import { hasShopGenerator } from '@/lib/shop/product-delivery';
import { PriceLabel } from '@/components/shop/price-label';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';
import { InteriorIntro } from '@/components/public/interior-intro';

export default function ShopFavorites() {
  const cart=useShopCartCtx();
  if(!cart) return null;
  return <main className="legalPage">
    <InteriorIntro theme="shop" title={{es:'Productos favoritos',en:'Favorite products',pt:'Produtos favoritos',zh:'商品收藏'}} back={{href:'/shop',label:'Tienda'}}/>
    {cart.favorites.length ? <ul className="shopLineList">{cart.favorites.map(p=><li className="shopLine" key={p.sku}>
      <Link href={'/shop/'+p.slug}>{p.name}</Link>
      {p.priceMinor>0 && <PriceLabel offer={cart.prices[p.sku]} base={p.priceMinor}/>}
      <div className="marketingActions">
        {p.priceMinor>0 && p.delivery!=='ai' && hasShopGenerator(p.sku) && <AddToCartButton sku={p.sku}/>}
        <button className="ghostButton" type="button" onClick={()=>cart.toggleFavorite(p.sku)}>
          <SiteText copy={{es:'Quitar de favoritos',en:'Remove from favorites',pt:'Tirar dos favoritos',zh:'取消收藏'}}/>
        </button>
      </div>
    </li>)}</ul> : <p><SiteText copy={{es:'Guarda un producto para verlo aquí.',en:'Save a product to see it here.',pt:'Guarde um produto para vê-lo aqui.',zh:'收藏的商品会显示在这里。'}}/></p>}
  </main>;
}
