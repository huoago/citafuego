'use client';

import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import type { Receipt } from '@/lib/shop/order-client';

export function ShopOrderStatus({status}: {status:string}) {
  const labels = {
    captured:{es:'Pago confirmado',en:'Payment confirmed',pt:'Pagamento confirmado',zh:'支付成功'},
    failed:{es:'Pago rechazado',en:'Payment declined',pt:'Pagamento recusado',zh:'支付失败'},
    refunded:{es:'Reembolsado',en:'Refunded',pt:'Reembolsado',zh:'已退款'},
    disputed:{es:'Pago en disputa',en:'Payment disputed',pt:'Pagamento contestado',zh:'付款有争议'},
    pending:{es:'Pendiente de confirmación',en:'Awaiting confirmation',pt:'Aguardando confirmação',zh:'等待付款确认'},
  } as const;
  return <SiteText copy={labels[status as keyof typeof labels] ?? labels.pending}/>;
}

export function ShopOrderReceipt({receipt}: {receipt:Receipt}) {
  return <section className="giftPanel" aria-live="polite">
    <h2><ShopOrderStatus status={receipt.status}/></h2>
    <p><code>{receipt.orderId}</code></p>
    {receipt.status==='captured' && receipt.entitlements?.length ? <>
      <h3><SiteText copy={{es:'Productos entregados',en:'Delivered products',pt:'Produtos entregues',zh:'已发货商品'}}/></h3>
      <ul className="shopLineList">{receipt.entitlements.map(sku=>{
        const product=SHOP_PRODUCTS.find(p=>p.sku===sku);
        const edition=receipt.editions?.find(line=>line.sku===sku)?.number;
        return product && <li className="shopLine" key={sku}>
          <div><strong>{product.name}</strong>{edition && <p><Link href={'/shop/verify?n='+edition}><code>{edition}</code></Link></p>}</div>
          <Link className="ctaButton" prefetch={false} href={'/shop/'+product.slug+'/descarga?orden='+receipt.orderId}>
            <SiteText copy={{es:'Abrir producto',en:'Open product',pt:'Abrir produto',zh:'打开商品'}}/>
          </Link>
        </li>;
      })}</ul>
    </> : null}
  </section>;
}
