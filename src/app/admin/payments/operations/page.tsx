import {AnnualCheck} from './annual-check';
import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';
import { getYapeConfiguration } from '@/lib/mercado-pago/yape';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { getShopCheckoutConfiguration } from '@/lib/shop/sales';
import { comparisonFees,estimateFee,paymentChannels,priceScenarios } from '@/lib/payments/gateway';
import { checkPayment } from './actions';

export const dynamic='force-dynamic';
const date=new Intl.DateTimeFormat('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'});
const money=(minor:number|null,currency:string)=>minor===null?'Sin verificar':new Intl.NumberFormat('es-PE',{style:'currency',currency}).format(minor/100);
type Totals={provider:string;currency:string;orders:number;submitted:number;captured:number;failed:number;refunded:number;ever_captured:number;captured_minor:number;
  observed_refunded_minor:number|null;observed_fees_minor:number|null;observed_net_minor:number|null;with_fee:number;with_net:number;released:number};
type Recent={id:string;product_id:string;provider:string;currency:string;status:string;amount_minor:number;has_provider_id:boolean;created_at:string;
  refunded_minor:number|null;fee_minor:number|null;provider_net_minor:number|null;release_status:string|null};
type Product={product_id:string;provider:string;currency:string;orders:number;captured:number;captured_minor:number;observed_refunded_minor:number|null;observed_fees_minor:number|null;with_fee:number};
type Snapshot={totals:Totals[];recent:Recent[];products:Product[]};

export default async function PaymentOperations({searchParams}:{searchParams:Promise<{days?:string;check?:string}>}) {
  const auth=await requireAdmin(['super_admin','finance','analyst']);
  if (!auth) return <section className="adminPanel"><h2>Conciliación de pagos digitales</h2><p>Acceso restringido a los roles de pagos.</p></section>;
  const {days,check}=await searchParams;
  const span=days==='90'||days==='365'?days:'30';
  const end=new Date();
  const start=new Date(end.getTime()-Number(span)*86400000);
  const canCheck=auth.roles.some(role=>role==='super_admin'||role==='finance');
  const yape=getYapeConfiguration();
  const paypal=getPaypalReadiness();
  const [report,shop,profile]=await Promise.allSettled([
    auth.admin.rpc('admin_digital_payment_snapshot',{p_start:start.toISOString(),p_end:end.toISOString()}),
    getShopCheckoutConfiguration(),
    canCheck ? auth.admin.rpc('get_public_operator_profile') : Promise.resolve(null),
  ]);
  const snapshot=report.status==='fulfilled'&&!report.value.error ? report.value.data as Snapshot|null:null;
  const statuses={mercadopago:yape?`Yape ${yape.live?'producción':'pruebas'} · tienda ${shop.status==='fulfilled'&&shop.value?'habilitada':'cerrada'}`:'Credenciales sin confirmar',
    paypal:paypal.configured?`Credenciales ${paypal.environment} · aprobación para tienda sin verificar`:'Sin credenciales de API',
    'dlocal-go':'Afiliación y precios pendientes de confirmar','yape-empresa':'QR · conciliación manual','culqi':'Afiliación y tarifas pendientes de confirmar',
    izipay:'Afiliación y condiciones comerciales pendientes de confirmar'};
  const outcomes:Record<string,string>={
    verified:'Movimiento verificado en Mercado Pago. Se consultó el registro contable.',
    unavailable:'No se pudo completar la consulta.',
    channel_unavailable:'No hay un canal de Mercado Pago de producción configurado.',
    order_unavailable:'El registro de pedidos no respondió.',
    missing_reference:'La orden carece de una referencia válida de Yape en PEN.',
    provider_access_denied:'Mercado Pago denegó el acceso al movimiento para la credencial configurada.',
    provider_not_found:'Mercado Pago no encontró el movimiento con la credencial configurada.',
    provider_unavailable:'El proveedor no completó la consulta. Inténtalo de nuevo.',
    payment_mismatch:'Mercado Pago respondió, pero uno o más datos de identidad, comercio, entorno, referencia o importe no coinciden con la orden.',
    provider_response_incomplete:'La respuesta del proveedor no contiene todos los campos necesarios para conciliar.',
    accounting_unavailable:'El pago pasó la validación, pero no se pudo escribir la observación contable.',
  };
  return <section>
    <div className="adminSectionHeader"><div><h2>Conciliación de pagos digitales</h2><p>Pedidos de tienda, regalos y productos digitales. Montos separados por moneda.</p></div><Link className="ghostButton" href="/admin/payments">Volver a pagos</Link></div>
    {canCheck && <AnnualCheck profile={profile.status==='fulfilled'&&!profile.value?.error?profile.value?.data:null}
      live={yape?.live===true} listed={shop.status==='fulfilled'&&shop.value?.saleSkus.has('ASTRO_YEAR_REPORT')===true}/>}
    <section className="adminPanel"><h3>Canales</h3><div className="adminTableWrap"><table className="adminTable">
      <thead><tr><th scope="col">Canal</th><th scope="col">Estado técnico y comercial</th></tr></thead><tbody>{paymentChannels.map(channel=><tr key={channel.id}><td><a href={channel.url}>{channel.name}</a></td><td>{statuses[channel.id]}</td></tr>)}</tbody>
    </table></div></section>
    <form className="adminFilters"><label>Fecha de creación <select name="days" defaultValue={span}>{['30','90','365'].map(d=><option key={d} value={d}>Últimos {d} días</option>)}</select></label><button>Aplicar</button></form>
    {check&&Object.hasOwn(outcomes,check)&&<p role="status" className="adminNotice">{outcomes[check]}</p>}
    {!snapshot?<p role="alert" className="adminNotice danger">No se pudo cargar el registro contable.</p>:<>
      <section className="adminPanel"><h3>Resumen por canal y moneda</h3><div className="adminTableWrap"><table className="adminTable">
        <thead><tr><th>Canal</th><th>Órdenes / enviadas</th><th>Cobradas / fallidas / reembolsadas</th><th>Éxito histórico</th><th>Cobros brutos</th><th>Reembolsos del proveedor</th><th>Comisiones verificadas</th><th>Neto según proveedor</th><th>Liberadas</th></tr></thead>
        <tbody>{snapshot.totals.map(row=><tr key={`${row.provider}-${row.currency}`}><td>{row.provider} · {row.currency}</td><td>{row.orders} / {row.submitted}</td><td>{row.captured} / {row.failed} / {row.refunded}</td>
          <td>{row.submitted ? `${(100*row.ever_captured/row.submitted).toFixed(1)}%`:'—'}</td><td>{money(row.captured_minor,row.currency)}</td><td>{money(row.observed_refunded_minor,row.currency)}</td>
          <td>{money(row.observed_fees_minor,row.currency)} · {row.with_fee}/{row.orders}</td><td>{money(row.observed_net_minor,row.currency)} · {row.with_net}/{row.orders}</td><td>{row.released}</td></tr>)}</tbody>
      </table></div><p>Éxito histórico según capturas comprobadas y órdenes enviadas en el período. Las comisiones y el neto suman los movimientos disponibles. El saldo liberado por el proveedor requiere conciliación separada con el extracto bancario.</p></section>
      <section className="adminPanel"><h3>Movimientos por producto</h3><div className="adminTableWrap"><table className="adminTable">
        <thead><tr><th>Producto</th><th>Canal</th><th>Órdenes</th><th>Cobros brutos</th><th>Reembolsos observados</th><th>Comisión observada</th></tr></thead>
        <tbody>{snapshot.products.map(row=><tr key={`${row.product_id}-${row.provider}-${row.currency}`}><td>{row.product_id==='SHOP_CART'?'Carrito con cobro conjunto':row.product_id}</td><td>{row.provider} · {row.currency}</td><td>{row.orders}</td>
          <td>{money(row.captured_minor,row.currency)}</td><td>{money(row.observed_refunded_minor,row.currency)}</td><td>{money(row.observed_fees_minor,row.currency)} · {row.with_fee}/{row.orders}</td></tr>)}</tbody>
      </table></div><p>Margen real pendiente de conciliación bancaria y de costos de generación, impuestos y conversión.</p></section>
      <section className="adminPanel"><h3>Consultar movimientos</h3><div className="adminTableWrap"><table className="adminTable">
        <thead><tr><th>Orden</th><th>Fecha</th><th>Estado</th><th>Importe</th><th>Comisión</th><th>Neto del proveedor</th><th>Liberación</th><th>Consulta</th></tr></thead>
        <tbody>{snapshot.recent.map(row=><tr key={row.id}><td><b>{row.product_id}</b><br/><code>{row.id.slice(0,8)}</code></td><td>{date.format(new Date(row.created_at))}</td><td>{row.status}</td>
          <td>{money(row.amount_minor,row.currency)}</td><td>{money(row.fee_minor,row.currency)}</td><td>{money(row.provider_net_minor,row.currency)}</td><td>{row.release_status??'Sin verificar'}</td>
          <td>{canCheck&&row.provider==='yape'&&row.has_provider_id?<form action={checkPayment}>
            <input type="hidden" name="order" value={row.id}/><input type="hidden" name="days" value={span}/><button className="adminButton">Consultar Mercado Pago</button>
          </form>:row.has_provider_id?'—':'Sin referencia'}</td></tr>)}</tbody>
      </table></div>{!snapshot.recent.length&&<p>Sin movimientos en este período.</p>}</section>
    </>}
    <section className="adminPanel"><h3>Comparación de costos en soles</h3><p>Simulación de comisiones. El saldo estimado excluye reembolsos, generación, costo cambiario, impuestos de la venta y retiro.</p>
      <div className="adminTableWrap"><table className="adminTable"><thead><tr><th>Precio</th>{comparisonFees.map(item=><th key={item.source}>{item.source}<br/>Comisión / saldo</th>)}</tr></thead>
        <tbody>{priceScenarios.map(price=><tr key={price}><th scope="row">{money(price,'PEN')}</th>{comparisonFees.map(item=>{const fee=estimateFee(price,item)!;return <td key={item.source}>{money(fee,'PEN')} / {money(price-fee,'PEN')}</td>;})}</tr>)}</tbody>
      </table></div><p>El redondeo de Yape Empresa corresponde a una estimación por venta. La liquidación aplica la comisión al total diario elegible.</p>
    </section>
  </section>;
}
