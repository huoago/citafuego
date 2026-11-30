import Link from 'next/link';
import { loadPeruCatalog,formatPrice } from '@/lib/billing/catalog';
import { StoreCheckoutButton } from '@/components/store/store-checkout-button';
export const dynamic='force-dynamic';
export default async function Page(){
  const[offers,yapeOffers]=await Promise.all([loadPeruCatalog('USD'),loadPeruCatalog('PEN')]);
  const yapeById=new Map(yapeOffers.map(offer=>[offer.id,offer]));
  return <section><div className="pageHeader"><p className="eyebrow">Extras sin trucos</p><h1>Tienda</h1><p className="muted">Compra Boost o SuperFuego únicamente mediante la pasarela real configurada. Los créditos se entregan después de la confirmación del proveedor.</p></div><div className="planStack">{offers.filter(x=>x.kind!=='subscription').map(o=>{const yapeOffer=yapeById.get(o.id);return <article className="planCard" key={o.id}><h2>{o.name}</h2><strong>{formatPrice(o.price)}</strong><ul>{Object.entries(o.entitlements).map(([k,v])=><li key={k}>✓ {k==='boost_minutes'?\x60${v} minutos de Boost\x60:k==='superfuegos'?\x60${v} SuperFuego\x60:String(v)}</li>)}</ul>{o.price?<StoreCheckoutButton productId={o.id} label={\x60Comprar ${o.name}\x60} yapePriceLabel={yapeOffer?.price?formatPrice(yapeOffer.price):undefined} mercadoPagoPublicKey={process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY??''}/>:<div className="planStatus">Precio no disponible</div>}</article>})}</div><div className="softPanel"><h2>Facturación</h2><p>Si el proveedor de pago no está habilitado, el botón informa que el cobro no está disponible y CitaFuego no crea créditos falsos.</p><Link className="ghostButton" href="/premium">Ver suscripciones</Link></div></section>
}
