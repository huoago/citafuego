'use client';
import Link from 'next/link';
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import type { Currency, ObservatoryData, ObservatoryRange, Order } from '@/lib/admin/observatory';
import { ReviewQueue, VideoCommand, type ReviewTask } from './video-command';
import { CommandEffects } from './command-effects';
import { PerformanceChart, Sparkline } from './observatory-charts';
import { ObservatorySphere, observatoryColors } from './observatory-sphere';
import styles from './observatory.module.css';

const number=new Intl.NumberFormat('es-PE');
const money=(value:number,currency:Currency='PEN')=>new Intl.NumberFormat('es-PE',{style:'currency',currency,maximumFractionDigits:2}).format(value/100);
const dateShort=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'});
const labels:Record<string,string>={created:'Pendiente',approved:'Aprobada',captured:'Pagada',failed:'Fallida',refunded:'Reembolsada',disputed:'En disputa',
  shop:'Productos digitales',astro:'Astrología',tools:'Herramientas',gifts:'Regalos',home:'Inicio',ai:'IA gratis',direct:'Directo',search:'Buscadores',social:'Redes sociales',referral:'Referencias',other:'Otras páginas'};
const navigation: {href:string;name:string;icon:InterfaceIconName;roles?:string[]}[]=[
  {href:'/admin',name:'Resumen',icon:'grid'},
  {href:'/admin/merchant/products',name:'Productos',icon:'bag',roles:['super_admin','finance','analyst']},
  {href:'#astro-metric',name:'Astrología',icon:'orbit'},
  {href:'#observatory-orders',name:'Órdenes',icon:'file',roles:['super_admin','finance','analyst']},
  {href:'/admin/users',name:'Usuarios',icon:'people',roles:['super_admin','analyst','growth']},
  {href:'/admin/analytics',name:'Analítica',icon:'chart'},
  {href:'/admin/content',name:'Contenido',icon:'write',roles:['super_admin','content']},
  {href:'/admin/settings',name:'Ajustes',icon:'settings',roles:['super_admin']},
];

const periods=[['today','Hoy'],['week','7D'],['month','30D'],['custom','Personalizado']] as const;
type MetricValue={ id:string;title:string;value:string;sub:string;spark:number[] };
function Metric({item,active,color,onSelect}:{item:MetricValue;active:boolean;color:string;onSelect:()=>void}) {
  return <button type="button" className={styles.metric} id={item.id} aria-pressed={active} onClick={onSelect}
    style={{'--signal':color} as React.CSSProperties}><small>{item.title}</small><strong>{item.value}</strong>
    <span>{item.sub}</span><Sparkline values={item.spark}/></button>;
}
const statusText=(value:string)=>labels[value]??value;
const formatPct=(value:number)=>new Intl.NumberFormat('es-PE',{style:'percent',maximumFractionDigits:2}).format(value);

function Header({nav,status,at,updates,onRefresh,collapsed,onCollapse}:{nav:typeof navigation;status:string;at?:string;updates:number;onRefresh:()=>void;collapsed:boolean;onCollapse:()=>void}) {
  const [search,setSearch]=useState('');
  const matches=nav.filter(item=>item.name.toLowerCase().includes(search.toLowerCase().trim())).slice(0,6);
  return <header className={styles.top}>
    <div className={styles.topTitle}><button type="button" className={styles.iconButton} onClick={onCollapse} aria-label={collapsed?'Expandir navegación':'Contraer navegación'} aria-expanded={!collapsed}><InterfaceIcon name="list"/></button>
      <span>CitaFuego</span><strong>Centro de mando</strong>
    </div>
    <div className={styles.topActions}>
      <div className={styles.systemStatus} data-status={status}><i/>{status==='live'?'Datos en línea':status==='updating'?'Actualizando':'Datos sin actualizar'}
        {at&&<small>{dateShort.format(new Date(at))}</small>}</div>
      <form className={styles.search} onSubmit={event=>event.preventDefault()}><InterfaceIcon name="search"/>
        <input type="search" aria-label="Buscar destino en administración" placeholder="Buscar sección" value={search} onChange={e=>setSearch(e.target.value)}/>
        {search.trim()&&<div className={styles.searchResults}>{matches.length?matches.map(item=><Link key={item.href} href={item.href} onClick={()=>setSearch('')}>{item.name}</Link>):<span>Sin resultados</span>}</div>}
      </form>
      <details className={styles.notifications}><summary aria-label="Notificaciones"><InterfaceIcon name="bell"/></summary><div>
        <strong>Actividad registrada</strong><p>{number.format(updates)} registros recientes en el periodo.</p>
        <a href="#observatory-feed">Ver actividad</a>
      </div></details>
      <button type="button" className={styles.iconButton} aria-label="Actualizar datos" onClick={onRefresh}>↻</button>
      <Link className={styles.avatar} href="/perfil" aria-label="Mi perfil">CF</Link>
    </div>
  </header>;
}

function Donut({values,title}:{values:Record<string,number>;title:string}) {
  const entries=Object.entries(values).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1]);
  const top=entries.slice(0,5);
  if(entries.length>5)top.push(['other',entries.slice(5).reduce((sum,[,size])=>sum+size,0)]);
  const sum=entries.reduce((acc,[,count])=>acc+count,0);
  const colors=['#69e4f8','#8188ff','#41e2ab','#5592ff','#efb579','#bb8ff7'];
  const stops=top.map((item,i)=>{
    const begin=top.slice(0,i).reduce((total,[,value])=>total+value,0);
    return colors[i]+' '+(begin/sum*360)+'deg '+((begin+item[1])/sum*360)+'deg';
  });
  return <div className={styles.donutGroup}>
    <div className={styles.donut} style={{background:stops.length?'conic-gradient('+stops.join(',')+')':'#1c2a3b'}} role="img" aria-label={title+': '+number.format(sum)}>
      <span><strong>{number.format(sum)}</strong><small>{title}</small></span>
    </div>
    <div className={styles.donutLegend}>
      {top.length?top.map(([key,value],i)=><div key={key}><i style={{background:colors[i]}}/><span>{labels[key]??key}</span><b>{formatPct(value/sum)}</b></div>):<p>Sin datos para el periodo.</p>}
    </div>
  </div>;
}

function Orders({orders}:{orders:Order[]|null}) {
  const [sort,setSort]=useState<{key:'created_at'|'amount_minor'|'status';ascending:boolean}>({key:'created_at',ascending:false});
  const [currency,setCurrency]=useState('all');
  const [expanded,setExpanded]=useState<string|null>(null);
  const [search,setSearch]=useState('');
  if(!orders)return <p className={styles.empty}>El detalle de órdenes está disponible para los roles de pagos.</p>;
  const filtered=orders.filter(order=>(currency==='all'||currency===order.currency)&&
    (order.id+' '+order.product_id+' '+order.provider).toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>{
      const difference=sort.key==='amount_minor'?a.amount_minor-b.amount_minor:String(a[sort.key]).localeCompare(String(b[sort.key]));
      return sort.ascending?difference:-difference;
    });
  const change=(key:typeof sort.key)=>setSort(previous=>({key,ascending:previous.key===key?!previous.ascending:true}));
  const th=(key:typeof sort.key,label:string)=><th scope="col" aria-sort={sort.key===key?(sort.ascending?'ascending':'descending'):'none'}><button type="button" onClick={()=>change(key)}>{label} {sort.key===key?(sort.ascending?'↑':'↓'):'↕'}</button></th>;
  return <>
    <div className={styles.orderControls}><input type="search" aria-label="Buscar orden" placeholder="ID, producto o proveedor" value={search} onChange={e=>setSearch(e.target.value)}/>
      <select aria-label="Filtrar moneda" value={currency} onChange={e=>setCurrency(e.target.value)}><option value="all">Todas las monedas</option><option>PEN</option><option>USD</option></select></div>
    <div className={styles.tableWrap}><table><thead><tr><th scope="col">Orden</th>{th('created_at','Fecha')}{th('amount_minor','Importe')}{th('status','Estado')}<th scope="col">Acción</th></tr></thead>
      <tbody>{filtered.map(order=><Fragment key={order.id}><tr><td><button type="button" className={styles.expandOrder} aria-expanded={expanded===order.id} onClick={()=>setExpanded(v=>v===order.id?null:order.id)} title={order.id}>#{order.id.slice(0,8)} {expanded===order.id?"−":"+"}</button><small>{order.product_id}</small></td>
        <td>{dateShort.format(new Date(order.created_at))}</td><td>{money(order.amount_minor,order.currency)}</td>
        <td><span className={styles.badge} data-order-state={order.status}>{statusText(order.status)}</span></td>
        <td><Link href={order.product_id==='SHOP_CART'?'/admin/payments/shop?status='+order.status:'/admin/gifts'}>Revisar ↗</Link></td></tr>{expanded===order.id&&<tr className={styles.expandedOrder}><td colSpan={5}><div><span>ID: <b>{order.id}</b></span><span>Proveedor: <b>{order.provider}</b></span><span>Producto: <b>{order.product_id}</b></span><span>Estado: <b>{statusText(order.status)}</b></span><span>Importe: <b>{money(order.amount_minor,order.currency)}</b></span></div></td></tr>}</Fragment>)}
      {!filtered.length&&<tr><td colSpan={5}>Sin órdenes para el filtro seleccionado.</td></tr>}</tbody></table></div>
  </>;
}

export function Observatory({ initial, initialRange, roles, reviewTasks=[] }: { initial:ObservatoryData|null;initialRange:ObservatoryRange;roles:string[];reviewTasks?:ReviewTask[] }) {
  const [data,setData]=useState(initial);
  const [range,setRange]=useState(initialRange);
  const [formOpen,setFormOpen]=useState(false);
  const [status,setStatus]=useState(initial?'live':'error');
  const [collapsed,setCollapsed]=useState(false);
  const [focusMetric,setFocusMetric]=useState(-1);
  const requests=useRef({ latest:0, pending:false });
  const visibleNav=navigation.filter(item=>!item.roles||item.roles.some(role=>roles.includes(role)));
  const reload=useCallback(async(selected:ObservatoryRange, signal?:AbortSignal)=>{
    const id=++requests.current.latest;
    requests.current.pending=true;
    setStatus('updating');
    try {
      const request=new URLSearchParams(selected);
      const response=await fetch('/api/admin/observatory?'+request,{signal,cache:'no-store'});
      if(!response.ok)throw Error('metrics');
      const result=await response.json() as {data:ObservatoryData;range:ObservatoryRange};
      if(!signal?.aborted&&id===requests.current.latest){setData(result.data);setRange(result.range);setFormOpen(false);setStatus('live');}
    } catch {if(!signal?.aborted&&id===requests.current.latest)setStatus('error');}
    finally { if(id===requests.current.latest)requests.current.pending=false; }
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const id=window.setInterval(()=>{if(!document.hidden&&!requests.current.pending)void reload(range,controller.signal);},45000);
    return()=>{controller.abort();window.clearInterval(id);};
  },[range,reload]);
  function custom(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const inputs=new FormData(event.currentTarget);
    void reload({period:'custom',from:String(inputs.get('from')),to:String(inputs.get('to'))});
  }
  const days=data?.timeline??[];
  const sum=(field:keyof Pick<ObservatoryData['timeline'][number],'pen'|'usd'|'users'|'units'|'horoscope'|'paid'|'views'>)=>days.reduce((n,day)=>n+day[field],0);
  const views=data?.funnels.productViews??0, paid=data?.funnels.paid??0, conversion=views?paid/views:0;
  const values=data ? [
    {id:'revenue',title:'Ingresos de tienda',value:money(sum('pen')),sub:sum('usd')?'+ '+money(sum('usd'),'USD'):'Pagos capturados · PEN',spark:days.map(day=>day.pen)},
    {id:'active',title:'Usuarios activos',value:number.format(data.active),sub:'Con al menos un evento',spark:days.map(day=>day.users)},
    {id:'sales',title:'Productos vendidos',value:number.format(sum('units')),sub:'Unidades pagadas',spark:days.map(day=>day.units)},
    {id:'astro-metric',title:'Vistas de horóscopo',value:number.format(sum('horoscope')),sub:'Visitas registradas',spark:days.map(day=>day.horoscope)},
    {id:'conversion',title:'Conversión de tienda',value:views?formatPct(conversion):'—',sub:'Pedidos pagados / vistas de producto',spark:[]},
    {id:'average',title:'Pedido medio',value:data.paidPen?money(sum('pen')/data.paidPen):'—',sub:data.paidUsd?'USD: '+money(sum('usd')/data.paidUsd,'USD'):'Importe medio de pedidos PEN',spark:data.paidUsd?[]:days.map(day=>day.paid?day.pen/day.paid:0)},
  ] : [];
  const focused=values[focusMetric];
  const metric=(item:MetricValue,index:number)=><Metric key={item.id} item={item} color={observatoryColors[index]} active={focusMetric===index}
    onSelect={()=>setFocusMetric(previous=>previous===index?-1:index)}/>;
  const maxViews=Math.max(1,...days.map(day=>day.views)), maxUnits=Math.max(1,...(data?.products??[]).map(item=>item.units));
  return <section className={styles.observatory} data-observatory data-collapsed={collapsed}>
    <Header nav={visibleNav} status={status} at={data?.at} updates={data?.feed.length??0} onRefresh={()=>void reload(range)} collapsed={collapsed} onCollapse={()=>setCollapsed(value=>!value)}/>
    <div className={styles.shell} data-observatory-shell>
      <nav className={styles.side} data-observatory-nav aria-label="Navegación del centro de mando">
        {visibleNav.map(item=><Link key={item.href} href={item.href} title={item.name} aria-label={item.name} aria-current={item.href==='/admin'?'page':undefined}><InterfaceIcon name={item.icon}/><span>{item.name}</span></Link>)}
      </nav>
      <div className={styles.content}>
        <div className={styles.overview}>
          <div><p className={styles.kicker}>Operaciones · CitaFuego</p><h1>Visión general</h1><p>{range.from} – {range.to} · hora de Lima</p></div>
          <div className={styles.periodBlock}>
            <div className={styles.periods} role="group" aria-label="Periodo de métricas">{periods.map(([id,label])=>
              <button key={id} type="button" aria-pressed={id===range.period&&!formOpen} onClick={()=>{
                if(id==='custom'){setFormOpen(value=>!value);return;}
                setFormOpen(false);void reload({...range,period:id});
              }}>{label}</button>)}</div>
            {formOpen&&<form onSubmit={custom}><label>Desde<input name="from" type="date" required defaultValue={range.from}/></label><label>Hasta<input name="to" type="date" required defaultValue={range.to}/></label><button>Aplicar</button></form>}
          </div>
        </div>
        {status==='error'&&<p role="status" className={styles.alert}>No se pudieron actualizar las métricas para el periodo. Usa Actualizar datos o elige un rango de hasta 90 días.</p>}
        {data&&<>
          <div className={styles.hero}>
            <div className={styles.metricColumn}>{values.slice(0,3).map(metric)}</div>
            <div className={styles.core}>
              <div className={styles.coreTitle}><i/><span aria-live="polite">{focused?focused.title+' · '+focused.value:'Actividad de plataforma'}</span></div>
              <ObservatorySphere activity={sum('views')+data.active} selected={focusMetric} onSelect={setFocusMetric}/>
              <div className={styles.coreSignals} aria-label="Entradas y salidas agregadas">
                <svg viewBox="0 0 480 240" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#718a9c" strokeWidth=".8" opacity=".55"><path d="M0 55 C120 55 102 117 174 117"/><path d="M0 150 C120 150 102 125 174 125"/><path d="M306 110 C378 110 360 55 480 55"/><path d="M306 128 C378 128 360 150 480 150"/></g></svg>
                <div><span>Entradas <b>{number.format(data.funnels.entries)}</b></span><span>Vistas <b>{number.format(data.funnels.productViews)}</b></span></div>
                <div><span>Carrito <b>{number.format(data.funnels.cart)}</b></span><span>Pago <b>{number.format(data.funnels.paid)}</b></span></div>
              </div>
              <div className={styles.coreBalance}>
                {(['today','week','month'] as const).map((period,i)=>
                  <span key={period}><small>{['Hoy','7 días','30 días'][i]}</small><b>{money(data.balances[period].PEN)}</b>
                    {data.balances[period].USD>0&&<small>{money(data.balances[period].USD,'USD')}</small>}</span>)}
              </div>
            </div>
            <ReviewQueue tasks={reviewTasks}/>
            <div className={styles.secondaryMetrics}>{values.slice(3).map((item,index)=>metric(item,index+3))}</div>
          </div>

          <VideoCommand data={data}/>
          <details className={styles.effectDetails}><summary>Laboratorio de efectos · Code body / Layer explode</summary><CommandEffects data={data} selected={focusMetric} onSelect={setFocusMetric}/></details>
          <div className={styles.chartGrid}>
            <PerformanceChart key={range.from+range.to} days={days}/>
            <section className={styles.panel}><header className={styles.panelHead}><h2>Productos destacados</h2><span>Unidades vendidas</span></header>
              <div className={styles.ranked}>{data.products.length?data.products.map(product=><div key={product.sku}>
                <div><span>{product.name}</span><b>{product.units} · {product.views} vistas</b></div>
                <span role="meter" aria-label={product.name} aria-valuenow={product.units} aria-valuemin={0} aria-valuemax={maxUnits}><i style={{width:(product.units/maxUnits*100)+'%'}}/></span>
              </div>):<p>Sin actividad de producto para el periodo.</p>}</div>
            </section>
            <section className={styles.panel}><header className={styles.panelHead}><h2>Distribución de tráfico</h2></header>
              <div className={styles.donuts}><Donut values={data.sources} title="Entradas"/><Donut values={data.sections} title="Vistas por sección"/></div>
            </section>
            <section className={styles.panel}><header className={styles.panelHead}><h2>Actividad diaria</h2><span>Vistas registradas</span></header>
              <div className={styles.heatmap} role="group" aria-label="Detalle de vistas por fecha">{days.map(day=><button key={day.day}
                type="button" title={day.day+' · '+day.views+' vistas'} aria-label={day.day+' · '+day.views+' vistas'}
                style={{background:day.views?'color-mix(in srgb,#45d3ff '+Math.round(23+day.views/maxViews*68)+'%,#151e31)':'#172336'}}>
                <span>{day.day.slice(8)}</span><span className={styles.heatTip}>{day.day} · {day.views} vistas</span></button>)}</div>
            </section>
            <section className={styles.panel}><header className={styles.panelHead}><h2>Embudo de tienda</h2><span>Etapas registradas</span></header>
              <div className={styles.funnel}>{([[data.funnels.entries,'Entradas'],[views,'Vistas de producto'],[data.funnels.cart,'Añadidos al carrito'],[paid,'Compras pagadas']] as const)
                .map(([value,label],i)=><div key={label} style={{'--level':(100-i*11)+'%'} as React.CSSProperties}><span>{label}</span><strong>{number.format(value)}</strong></div>)}</div>
              <div className={styles.rate}><i style={{background:'conic-gradient(#6ce3eb 0 '+Math.min(conversion,1)*360+'deg,#223447 0)'}}/><span>{views?formatPct(conversion):'—'} <small>Compras / vistas de producto</small></span></div>
            </section>
            <section className={styles.panel} id="observatory-feed"><header className={styles.panelHead}><h2>Actividad reciente</h2><span>Actualización cada 45 s</span></header>
              <div className={styles.feed}>{data.feed.length?data.feed.slice(0,10).map((item,i)=><div key={item.at+item.kind+i}><i data-kind={item.kind}/><span>
                {item.kind==='signup'?'Nueva cuenta':item.kind==='order'?'Orden · '+statusText(item.label):'Vista · '+(labels[item.label]??item.label)}
                </span><time dateTime={item.at}>{dateShort.format(new Date(item.at))}</time></div>):<p>Sin actividad registrada para el periodo.</p>}</div>
            </section>
          </div>
          <section id="observatory-orders" className={styles.panel}><header className={styles.panelHead}><h2>Órdenes recientes</h2><span>Tienda y regalos</span></header><Orders orders={data.orders}/></section>
          <p className={styles.note}>Vistas con consentimiento y actividad de cuentas registradas. Los importes se presentan por moneda. El embudo compara etapas agregadas y no identifica a visitantes individuales.</p>
        </>}
      </div>
    </div>
  </section>;
}
