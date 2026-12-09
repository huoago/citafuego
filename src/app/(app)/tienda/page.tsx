import { freeAccess } from '@/lib/features/free-access';
import Link from 'next/link';
import { loadPeruCatalog,formatPrice } from '@/lib/billing/catalog';
import { StoreCheckoutButton } from '@/components/store/store-checkout-button';
export const dynamic='force-dynamic';
export default async function Page(){
  if (freeAccess) return <section className="softPanel">
    <h1>Extras gratis</h1>
    <p>Usa SuperFuego en la sección Descubrir y solicita un impulso desde tu perfil.</p>
    <div className="heroActions"><Link className="ctaButton" href="/descubrir">Descubrir</Link><Link className="ghostButton" href="/boost">Impulso de perfil</Link></div>
  </section>;
  const offers=(await loadPeruCatalog()).filter(x=>x.kind!=='subscription');return <section><div className="pageHeader"><p className="eyebrow">Extras sin trucos</p><h1>Tienda</h1><p className="muted">Compra Boost o SuperFuego únicamente mediante la pasarela real configurada. Los créditos se entregan después de la confirmación del proveedor.</p></div><div className="planStack">{offers.map(o=><article className="planCard" key={o.id}><h2>{o.name}</h2><strong>{formatPrice(o.price)}</strong><ul>{Object.entries(o.entitlements).map(([k,v])=><li key={k}>✓ {k==='boost_minutes'?`${v} minutos de Boost`:k==='superfuegos'?`${v} SuperFuego`:String(v)}</li>)}</ul>{o.price?<StoreCheckoutButton productId={o.id} label={`Comprar ${o.name}`}/>:<div className="planStatus">Precio no disponible</div>}</article>)}</div><div className="softPanel"><h2>Facturación</h2><p>Si el proveedor de pago no está habilitado, el botón informa que el cobro no está disponible y CitaFuego no crea créditos falsos.</p><Link className="ghostButton" href="/premium">Ver suscripciones</Link></div></section>}
