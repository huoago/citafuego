import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';
import { privateMetadata } from '@/lib/seo';
import { formatPEN } from '@/lib/shop/catalog';

export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Panel de tienda | CitaFuego Admin'};

type Summary={views:number;productViews:number;orders:number;paid:number;refunded:number;units:number;gross:number;adViews:number;adClicks:number};
type Day={day:string;views:number;orders:number};
type Traffic={dimension:string;section:string;views:number};
type Product={sku:string;name:string;views:number;sold:number;refunded:number;gross:number};
type Data={summary:Summary;timeline:Day[];pages:Traffic[];sections:Omit<Traffic,'dimension'>[];products:Product[]};

const number=new Intl.NumberFormat('es-PE');
const descriptions:Record<string,string>={home:'Inicio',shop:'Tienda',gifts:'Regalos',astro:'Astrología y cultura',events:'Eventos'};
const page='/admin/analytics';

function Timeline({days,field,title}: {days:Day[];field:'views'|'orders';title:string}) {
  const max=Math.max(1,...days.map(day=>day[field]));
  return <figure className="adminPanel merchantChart">
    <figcaption><strong>{title}</strong></figcaption>
    <div aria-hidden="true" className="merchantBars">{days.map(day=><div key={day.day} title={day.day+' · '+day[field]}
      style={{height:Math.max(0,100*day[field]/max)+'%'}}/>)}</div>
    {days.length>0&&<div className="merchantChartAxis"><time>{days[0].day}</time><time>{days[days.length-1].day}</time></div>}
    <details><summary>Datos por día</summary><ul>{days.map(day=><li key={day.day}>{day.day} · {number.format(day[field])}</li>)}</ul></details>
  </figure>;
}

export default async function MerchantDashboard({searchParams}: {searchParams:Promise<{days?:string;view?:string;q?:string}>}) {
  const auth=await requireAdmin(['super_admin','finance','growth','analyst','content']);
  if(!auth) return null;
  const params=await searchParams;
  const dayCount=params.days==='7'?7:params.days==='90'?90:30;
  const mode=params.view==='pages'?'pages':params.view==='products'?'products':'overview';
  const search=typeof params.q==='string'?params.q.toLowerCase().trim().slice(0,80):'';
  const result=await auth.admin.rpc('admin_merchant_analytics',{p_days:dayCount});
  const data=result.data as Data|null;
  const path=(days:number,view:string)=>page+'?days='+days+'&view='+view;
  return <section className="adminPage merchantDashboard">
    <div className="adminSectionHeader"><div><h1>Panel de tienda</h1><p>Tráfico, pedidos y ventas de productos digitales.</p></div>
      <div className="marketingActions"><Link className="ghostButton" href="/admin/merchant/products">Precios y ofertas</Link>
        <Link className="ghostButton" href="/admin/merchant/ads">Contenido de anuncios</Link></div></div>
    <nav aria-label="Periodo" className="marketingActions">{[7,30,90].map(days=>
      <Link className={days===dayCount?'ctaButton':'ghostButton'} href={path(days,mode)} key={days} aria-current={days===dayCount?'page':undefined}>{days} días</Link>)}</nav>
    <nav aria-label="Sección del panel" className="marketingActions">{[['overview','Resumen'],['pages','Páginas y secciones'],['products','Productos']].map(([value,label])=>
      <Link className={mode===value?'ctaButton':'ghostButton'} href={path(dayCount,value)} key={value} aria-current={mode===value?'page':undefined}>{label}</Link>)}</nav>
    {result.error||!data?<p role="alert">No se pudieron consultar las métricas.</p>:<>
      {mode==='overview'&&<>
        <div className="adminMetricGrid">{[
          ['Vistas del sitio',number.format(data.summary.views)],
          ['Vistas de productos',number.format(data.summary.productViews)],
          ['Pedidos registrados',number.format(data.summary.orders)],
          ['Pedidos pagados',number.format(data.summary.paid)],
          ['Unidades vendidas',number.format(data.summary.units)],
          ['Ventas registradas (PEN)',formatPEN(data.summary.gross)],
          ['Pedidos reembolsados',number.format(data.summary.refunded)],
          ['Anuncios · vistas / clics',number.format(data.summary.adViews)+' / '+number.format(data.summary.adClicks)]
        ].map(([label,value])=><article className="adminPanel" key={label}><small>{label}</small><strong>{value}</strong></article>)}</div>
        <div className="adminTwoColumns">
          <Timeline days={data.timeline} field="views" title="Vistas diarias"/>
          <Timeline days={data.timeline} field="orders" title="Pedidos pagados por fecha de pedido"/>
        </div>
      </>}
      {mode==='pages'&&<>
        <div className="adminTableWrap"><h2>Secciones</h2><table className="adminTable"><thead><tr><th>Sección</th><th>Vistas</th></tr></thead>
          <tbody>{data.sections.map(row=><tr key={row.section}><td>{descriptions[row.section]??row.section}</td><td>{number.format(row.views)}</td></tr>)}</tbody></table>
          {!data.sections.length&&<p>Aún no hay visitas registradas para este periodo.</p>}</div>
        <div className="adminTableWrap"><h2>Páginas</h2><table className="adminTable"><thead><tr><th>Página</th><th>Vistas</th></tr></thead>
          <tbody>{data.pages.map(row=><tr key={row.dimension}><td>{row.dimension}</td><td>{number.format(row.views)}</td></tr>)}</tbody></table></div>
      </>}
      {mode==='products'&&<>
        <form method="get" className="marketingActions">
          <input type="hidden" name="days" value={dayCount}/><input type="hidden" name="view" value="products"/>
          <label htmlFor="merchant-search">Buscar producto</label><input name="q" id="merchant-search" maxLength={80} defaultValue={search}/><button className="ghostButton">Buscar</button>
        </form>
        <div className="adminTableWrap"><table className="adminTable"><thead><tr><th>Producto</th><th>Vistas</th><th>Unidades vendidas</th><th>Reembolsos</th><th>Ventas</th></tr></thead>
          <tbody>{data.products.filter(row=>!search||(row.sku+' '+row.name).toLowerCase().includes(search)).map(row=><tr key={row.sku}>
            <td><strong>{row.name}</strong><br/><small>{row.sku}</small></td><td>{number.format(row.views)}</td><td>{number.format(row.sold)}</td>
            <td>{number.format(row.refunded)}</td><td>{formatPEN(row.gross)}</td></tr>)}</tbody></table></div>
      </>}
      <p className="adminHint">Vistas con consentimiento desde la activación del panel. Ventas en PEN por fecha de pedido y estado actual. Horario de Lima.</p>
    </>}
  </section>;
}
