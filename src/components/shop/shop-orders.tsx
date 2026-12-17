'use client';

import {Preview} from '@/components/showroom/preview';
import Link from 'next/link';
import { useCallback,useEffect,useState } from 'react';
import { SiteText } from '@/components/site-language';
import { SHOP_PRODUCTS,formatPEN } from '@/lib/shop/catalog';
import { refreshShopReceipt,shopSession,waitingForPayment,type Receipt } from '@/lib/shop/order-client';
import { ShopOrderReceipt,ShopOrderStatus } from './shop-order-receipt';

type Order=Receipt & {createdAt:string;items:string[];amountMinor:number;currency?:string};

export function ShopOrders({order}: {order?:string}) {
  const [orders,setOrders]=useState<Order[]>();
  const [receipt,setReceipt]=useState<Receipt>();
  const [error,setError]=useState(false);
  const pending=!!receipt && waitingForPayment(receipt.status);

  const refresh=useCallback(async (signal?:AbortSignal)=>{
    const session=shopSession();
    if (!session) { setOrders([]);setError(!!order);return; }
    try {
      const response=await fetch('/api/shop/checkout/orders',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({session}),signal});
      if(!response.ok) throw Error('orders_unavailable');
      const result=await response.json() as {orders:Order[]};
      const selected=order ? await refreshShopReceipt(order,session,signal).catch(()=>null) : null;
      if(!signal?.aborted) {setOrders(result.orders);setReceipt(selected ?? undefined);setError(!!order&&!selected);}
    } catch {if(!signal?.aborted) setError(true);}
  },[order]);

  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>void refresh(controller.signal),0);
    const interval=pending ? setInterval(()=>void refresh(controller.signal),12000) : undefined;
    return ()=>{controller.abort();clearTimeout(timer);clearInterval(interval);};
  },[refresh,pending]);

  return <>
    {error && <p role="alert"><SiteText copy={{es:'No se pudo consultar el pedido. Abre Mis pedidos en el navegador de la compra.',
      en:'Could not load the order. Open My orders in the browser used for the purchase.',
      pt:'Não foi possível consultar o pedido. Abra Meus pedidos no navegador da compra.',
      zh:'暂时无法读取该订单，请使用下单时的浏览器打开「我的订单」。'}}/></p>}
    {receipt && <ShopOrderReceipt receipt={receipt}/>}
    {orders?.length ? <ul className="shopLineList">{orders.map(item=><li className="shopLine" key={item.orderId}>
      <div><strong>{item.items.map(sku=>SHOP_PRODUCTS.find(p=>p.sku===sku)?.name ?? sku).join(' · ')}</strong>{item.items.map(sku=><Preview key={sku} sku={sku}/>)}
        <p><ShopOrderStatus status={item.status}/> · <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString('es-PE',{timeZone:'America/Lima'})}</time></p></div>
      <strong>{item.currency==='USD' ? 'USD '+(item.amountMinor/100).toFixed(2) : formatPEN(item.amountMinor)}</strong>
      <Link className="ghostButton" href={'/shop/orders?orden='+item.orderId}>
        <SiteText copy={{es:'Ver pedido',en:'View order',pt:'Ver pedido',zh:'查看订单'}}/>
      </Link>
    </li>)}</ul> : orders && !error && <p><SiteText copy={{es:'Todavía no tienes pedidos en este navegador.',en:'No orders in this browser yet.',
      pt:'Ainda não há pedidos neste navegador.',zh:'此浏览器暂无订单。'}}/></p>}
    <button className="ghostButton" type="button" onClick={()=>void refresh()}>
      <SiteText copy={{es:'Actualizar',en:'Refresh',pt:'Atualizar',zh:'刷新订单'}}/>
    </button>
  </>;
}
