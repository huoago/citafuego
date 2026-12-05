import Link from 'next/link';
import {requireAdmin} from '@/lib/admin/auth';
import {InterfaceTile} from '@/components/interface/tile';

export const dynamic='force-dynamic';

type Controls={qualifiedRealUsers?:number;threshold?:number;remaining?:number;gateOpen?:boolean;flags?:Record<string,{enabled:boolean}>;payments?:Record<string,number>};
type Provider={provider_slug:string;display_name:string;provider_kind:string;status:string;secrets_configured:boolean;account_configured:boolean;updated_at:string};
type Purchase={id:string;user_id:string;product_id:string;provider:string;provider_payment_id:string|null;amount_minor:number;currency:string;status:string;created_at:string;updated_at:string};
type Subscription={id:string;user_id:string;product_id:string;provider:string;provider_subscription_id:string|null;status:string;current_period_end:string|null;created_at:string};
type Product={id:string;name:string;kind:string;tier:string|null};

const money=(amountMinor:number,currency:string)=>{try{return new Intl.NumberFormat('es-PE',{style:'currency',currency}).format(amountMinor/100)}catch{return `${currency} ${(amountMinor/100).toFixed(2)}`}};
const shortId=(value:string|null|undefined)=>value?`${value.slice(0,8)}…${value.slice(-4)}`:'—';
const badge=(status:string)=>status.replaceAll('_',' ');

export default async function Payments(){
  const auth=await requireAdmin(['super_admin','finance','analyst']);if(!auth)return null;
  const canConfigure=auth.roles.some(r=>r==='super_admin'||r==='finance');
  const[cResult,pResult,purchasesResult,subscriptionsResult,productsResult]=await Promise.all([
    auth.admin.rpc('admin_get_platform_controls_v2'),
    auth.admin.rpc('admin_get_provider_status_v2'),
    auth.admin.from('purchases').select('id,user_id,product_id,provider,provider_payment_id,amount_minor,currency,status,created_at,updated_at').order('created_at',{ascending:false}).limit(100),
    auth.admin.from('subscriptions').select('id,user_id,product_id,provider,provider_subscription_id,status,current_period_end,created_at').order('created_at',{ascending:false}).limit(60),
    auth.admin.from('catalog_products').select('id,name,kind,tier').order('id'),
  ]);
  if(cResult.error||pResult.error)return <section><h2>Pagos</h2><div className="adminNotice danger">No se pudo cargar el centro de pagos.</div></section>;
  const c=(cResult.data??{}) as Controls;const providers=(pResult.data??[]) as Provider[];
  const purchases=(purchasesResult.data??[]) as Purchase[];const subscriptions=(subscriptionsResult.data??[]) as Subscription[];const products=(productsResult.data??[]) as Product[];
  const productMap=new Map(products.map(p=>[p.id,p]));const payEnabled=Boolean(c.flags?.PAYMENTS_ENABLED?.enabled);const m=c.payments??{};
  const pending=purchases.filter(x=>x.status==='pending').length;const refunded=purchases.filter(x=>x.status==='refunded').length;const chargebacks=purchases.filter(x=>x.status==='chargeback').length;const activeSubscriptions=subscriptions.filter(x=>x.status==='active'||x.status==='trialing').length;
  const providerReady=providers.filter(p=>p.secrets_configured&&p.account_configured&&['sandbox','live'].includes(p.status)).length;
  return <section>
    <div className="adminSectionHeader"><div><p className="eyebrow">Comercial · operaciones</p><h2>Pagos</h2><p className="muted">Centro operativo para proveedores, órdenes, suscripciones, conciliación y estado comercial. Los secretos nunca se muestran en HTML.</p></div>{canConfigure?<div className="adminInlineActions"><Link className="ghostButton" href="/admin/integrations">Configurar proveedores</Link><Link className="ghostButton" href="/admin/memberships">Productos y precios</Link></div>:null}</div>
    <nav className="interfaceTiles" aria-label="Operaciones de pago">
      <InterfaceTile href="/admin/payments/shop" name="Órdenes de tienda" icon="bag"/>
      <InterfaceTile href="/admin/payments/operations" name="Conciliación digital y costos" icon="payment"/>
      {canConfigure && <InterfaceTile href="/admin/payments/alipay" name="Canales de Alipay" icon="payment"/>}
    </nav>
    <div className={`adminNotice ${c.gateOpen?'':'warn'}`}><b>Gate comercial:</b> {c.qualifiedRealUsers??0}/{c.threshold??100} usuarios calificados · PAYMENTS_ENABLED: <b>{payEnabled?'ON':'OFF'}</b> · faltan {c.remaining??0}. {c.gateOpen&&payEnabled?'El procesamiento comercial está habilitado.':'La administración está disponible, pero el cobro real permanece bloqueado hasta cumplir el gate y habilitarlo expresamente.'}</div>
    <div className="adminMetricGrid"><article><small>Órdenes</small><strong>{m.total??0}</strong></article><article><small>Pagadas</small><strong>{m.paid??0}</strong></article><article><small>Fallidas · 24h</small><strong>{m.failed24h??0}</strong></article><article><small>Ingresos · minor units</small><strong>{m.revenueMinor??0}</strong></article><article><small>Pendientes · últimas 100</small><strong>{pending}</strong></article><article><small>Reembolsos / chargebacks</small><strong>{refunded} / {chargebacks}</strong></article><article><small>Suscripciones activas · últimas 60</small><strong>{activeSubscriptions}</strong></article><article><small>Proveedores listos</small><strong>{providerReady}/{providers.length}</strong></article></div>
    <div className="adminPanel"><div className="adminSectionHeader"><div><h3>Proveedores de pago</h3><p className="muted">Estado, credenciales y referencia de cuenta. La edición segura de secretos se realiza en Integraciones y se guarda en Vault.</p></div></div><div className="adminTableWrap"><table className="adminTable"><thead><tr><th>Proveedor</th><th>Tipo</th><th>Estado</th><th>Secretos</th><th>Cuenta</th><th>Readiness</th><th>Actualizado</th></tr></thead><tbody>{providers.filter(p=>p.provider_kind==='payment_payout').map(p=>{const ready=p.secrets_configured&&p.account_configured&&['sandbox','live'].includes(p.status);return <tr key={p.provider_slug}><td><b>{p.display_name}</b><br/><small>{p.provider_slug}</small></td><td>{p.provider_kind}</td><td><span className="adminBadge">{badge(p.status)}</span></td><td>{p.secrets_configured?'✓ Configurados':'Pendientes'}</td><td>{p.account_configured?'✓ Configurada':'Pendiente'}</td><td>{ready?'✓ Listo':'Requiere configuración'}</td><td>{new Date(p.updated_at).toLocaleString('es-PE')}</td></tr>})}{!providers.some(p=>p.provider_kind==='payment_payout')?<tr><td colSpan={7} className="adminEmpty">No hay proveedores de pago configurados.</td></tr>:null}</tbody></table></div></div>
    <div className="adminTableWrap"><div className="adminSectionHeader"><div><h3>Órdenes recientes</h3><p className="muted">Vista operativa de las últimas 100 compras. Las referencias externas se enmascaran para reducir exposición accidental.</p></div></div><table className="adminTable"><thead><tr><th>Fecha</th><th>Usuario</th><th>Producto</th><th>Proveedor</th><th>Importe</th><th>Estado</th><th>Referencia</th></tr></thead><tbody>{purchases.map(row=>{const product=productMap.get(row.product_id);return <tr key={row.id}><td>{new Date(row.created_at).toLocaleString('es-PE')}</td><td><code>{shortId(row.user_id)}</code></td><td><b>{product?.name??row.product_id}</b><br/><small>{product?.kind??'producto'}</small></td><td>{row.provider}</td><td>{money(Number(row.amount_minor),row.currency)}</td><td><span className="adminBadge">{badge(row.status)}</span></td><td><code>{shortId(row.provider_payment_id)}</code></td></tr>})}{!purchases.length?<tr><td colSpan={7} className="adminEmpty">Todavía no hay órdenes.</td></tr>:null}</tbody></table></div>
    <div className="adminTableWrap"><div className="adminSectionHeader"><div><h3>Suscripciones recientes</h3><p className="muted">Seguimiento de estado y vencimiento sin exponer identificadores completos del proveedor.</p></div></div><table className="adminTable"><thead><tr><th>Usuario</th><th>Producto</th><th>Proveedor</th><th>Estado</th><th>Fin de periodo</th><th>Referencia</th></tr></thead><tbody>{subscriptions.map(row=><tr key={row.id}><td><code>{shortId(row.user_id)}</code></td><td>{productMap.get(row.product_id)?.name??row.product_id}</td><td>{row.provider}</td><td><span className="adminBadge">{badge(row.status)}</span></td><td>{row.current_period_end?new Date(row.current_period_end).toLocaleString('es-PE'):'—'}</td><td><code>{shortId(row.provider_subscription_id)}</code></td></tr>)}{!subscriptions.length?<tr><td colSpan={6} className="adminEmpty">Todavía no hay suscripciones.</td></tr>:null}</tbody></table></div>
    <div className="adminNotice">Los reembolsos, chargebacks y conciliaciones externas solo deben ejecutarse contra un proveedor realmente configurado y mediante una API autenticada. Este panel no simula operaciones financieras ni expone claves, webhook secrets o tokens.</div>
  </section>;
}
