'use client';
import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { useShopCartCtx } from '@/lib/shop/cart';
import { PriceLabel } from '@/components/shop/price-label';
import { InteriorIntro } from '@/components/public/interior-intro';

const selectAll={es:'Seleccionar todo',en:'Select all',pt:'Selecionar tudo',zh:'全选'};
export default function CartPage() {
  const cart=useShopCartCtx();
  if (!cart) return null;
  const selected=new Set(cart.selected.map(p=>p.sku));
  return <main className="legalPage">
    <InteriorIntro theme="shop" title={{es:'Tu carrito',en:'Your cart',pt:'Seu carrinho',zh:'购物车'}} back={{href:'/shop',label:'Tienda'}}/>
    {!cart.products.length ? <p><SiteText copy={{es:'Aún no tienes productos.',en:'Your cart is empty.',pt:'Seu carrinho está vazio.',zh:'购物车暂无商品。'}}/> <Link href="/shop"><SiteText copy={{es:'Ver la tienda',en:'Browse shop',pt:'Ver loja',zh:'逛商城'}}/></Link></p>
    : <section className="giftPanel">
      <label className="checkboxRow">
        <input type="checkbox" checked={cart.selected.length===cart.products.length} onChange={e=>cart.selectAll(e.target.checked)}/>
        <SiteText copy={selectAll}/>
      </label>
      <ul className="shopLineList">
        {cart.products.map(p=><li className="shopLine" key={p.sku}>
          <div>
            <label className="checkboxRow"><input type="checkbox" checked={selected.has(p.sku)}
              onChange={e=>cart.select(p.sku,e.target.checked)}/><span>{p.name}</span></label>
            <Link href={'/shop/'+p.slug}><SiteText copy={{es:'Ver producto',en:'View product',pt:'Ver produto',zh:'查看商品'}}/></Link>
          </div>
          <PriceLabel offer={cart.prices[p.sku]} base={p.priceMinor}/>
          <div className="marketingActions">
            <button type="button" className="ghostButton" onClick={()=>cart.saveForLater(p.sku)}>
              <SiteText copy={{es:'Mover a favoritos',en:'Move to favorites',pt:'Mover para favoritos',zh:'移入收藏'}}/>
            </button>
            <button type="button" className="ghostButton" onClick={()=>cart.remove(p.sku)}>
              <SiteText copy={{es:'Quitar',en:'Remove',pt:'Remover',zh:'删除'}}/>
            </button>
          </div>
        </li>)}
      </ul>
      {freeAccess ? <p>Abre cada producto para personalizar y descargar gratis.</p> : <>
      <p aria-live="polite"><strong><SiteText copy={{es:'Total seleccionado',en:'Selected total',pt:'Total selecionado',zh:'已选商品合计'}}/> {cart.totalLabel}</strong> · {cart.selected.length}</p>
      {cart.selected.length>0 ? <Link className="ctaButton" href={'/shop/checkout?carrito='+encodeURIComponent(cart.selected.map(p=>p.sku).join(','))}>
        <SiteText copy={{es:'Confirmar pedido',en:'Review order',pt:'Revisar pedido',zh:'去结算'}}/>
      </Link> : <p><SiteText copy={{es:'Elige los productos para continuar.',en:'Select items to continue.',pt:'Selecione os produtos para continuar.',zh:'先选择要结算的商品。'}}/></p>}</>}
    </section>}
  </main>;
}
