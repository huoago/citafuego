'use client';
import {useState} from 'react';
import {giftsApi} from '@/lib/gifts/client';

export function GiftAdminStats(){
  const [stats,setStats]=useState<Record<string,unknown>|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function load(){
    setBusy(true);setError('');
    try{const s=await giftsApi.adminStats();setStats(s as Record<string,unknown>);}catch(e){setError(String((e as Error).message));}
    finally{setBusy(false);}
  }
  const v=(k:string)=>Number(stats?.[k]??0).toLocaleString('es-PE');
  const byTemplate=Array.isArray(stats?.byTemplate)?(stats.byTemplate as {template:string;n:number}[]):[];
  return <div className="adminPanel adminTechPanel">
    <h3>CitaFuego Gifts · Métricas reales</h3>
    {!stats?<button className="adminButton" disabled={busy} onClick={load}>{busy?'Cargando…':'Cargar métricas de regalos'}</button>:<>
      <div className="adminMetricGrid adminMetricGridCompact">
        <div className="adminMetric"><small>Proyectos (24h)</small><strong>{v('projects')} ({v('projects24h')})</strong></div>
        <div className="adminMetric"><small>Mensajes (24h)</small><strong>{v('messages')} ({v('messages24h')})</strong></div>
        <div className="adminMetric"><small>Compartidos / clics</small><strong>{v('shares')} / {v('clicks')}</strong></div>
        <div className="adminMetric"><small>Órdenes / cobradas</small><strong>{v('orders')} / {v('captured')}</strong></div>
        <div className="adminMetric"><small>Ingreso USD (cobrado)</small><strong>US${(Number(stats?.revenueMinorUsd??0)/100).toFixed(2)}</strong></div>
        <div className="adminMetric"><small>Reportes abiertos</small><strong>{v('reportsOpen')}</strong></div>
      </div>
      {byTemplate.length?<p>Por plantilla: {byTemplate.map(t=>`${t.template} ${t.n}`).join(' · ')}</p>:null}
    </>}
    {error?<p className="adminError">{error}</p>:null}
    <p className="adminHint">Solo eventos reales. Los cobros permanecen deshabilitados hasta verificar las credenciales del proveedor de pago.</p>
  </div>;
}
