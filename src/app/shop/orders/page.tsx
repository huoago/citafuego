import Link from 'next/link';
import { InteriorIntro } from '@/components/public/interior-intro';
import { ShopOrders } from '@/components/shop/shop-orders';

export const metadata={title:'Mis pedidos | CitaFuego',robots:{index:false,follow:false}};

export default async function OrdersPage({searchParams}: {searchParams:Promise<{orden?:string|string[]}>}) {
  const {orden}=await searchParams;
  return <main className="legalPage">
    <InteriorIntro theme="shop" title={{es:'Mis pedidos',en:'My orders',pt:'Meus pedidos',zh:'我的订单'}} back={{href:'/shop',label:'Tienda'}}/>
    <p><Link className="ghostButton" href="/shop/verify">Verificar edición / 核验收藏版</Link></p>
    <ShopOrders order={typeof orden==='string' ? orden : undefined}/>
  </main>;
}
