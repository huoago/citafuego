import Link from 'next/link';
import { Observatory } from '@/components/admin/observatory';
import { observatoryRange, observatoryRoles, type ObservatoryData } from '@/lib/admin/observatory';
import '../immersive-fonts.css';
import './admin-observatory.css';
import {ALL_ADMIN_ROLES,requireAdmin} from '@/lib/admin/auth';
export const dynamic='force-dynamic';
type Metrics={inactivePolicyDays?:number;users?:Record<string,number>;quality?:Record<string,number>;safety?:Record<string,number>;engagement?:Record<string,number>;deletionJobs?:Record<string,number>};
type Funnel={realAccounts?:number;legacyRegistrationResidue?:number;operationalAccounts?:number;privateStarted?:number;legalConsented?:number;profilesCreated?:number;activeProfiles?:number;profiles80Plus?:number;usersWithApprovedPhotos?:number;activeWithoutCurrentLegalConsent?:number};
type Growth={registrations?:Record<string,number>;directory?:Record<string,number>;traffic?:Record<string,number>;moderation?:Record<string,number>;boost?:Record<string,number>;payments?:Record<string,number>};
const value=(obj:Record<string,number>|undefined,key:string)=>Number(obj?.[key]??0).toLocaleString('es-PE');
const n=(obj:Record<string,number>|undefined,key:string)=>Number(obj?.[key]??0);
const funnelValue=(f:Funnel,key:keyof Funnel)=>Number(f[key]??0);
const growthValue=(g:Growth|undefined|null,section:keyof Growth,key:string)=>Number(g?.[section]?.[key]??0);
const pct=(part:number,total:number)=>total>0?Math.round(part/total*100):0;
export default async function AdminHome(){
 const auth=await requireAdmin(ALL_ADMIN_ROLES);if(!auth)return null;
 const range=observatoryRange();
 const canObserve=auth.roles.some(role=>observatoryRoles.some(allowed=>allowed===role));
 const[{data,error},{data:funnelData,error:funnelError},{data:growthData}, observatory]=await Promise.all([
   auth.admin.rpc('admin_get_dashboard_v2'),
   auth.admin.rpc('admin_get_lifecycle_funnel'),
   auth.admin.rpc('admin_get_growth_metrics'),
   canObserve ? auth.admin.rpc('admin_merchant_observatory',{p_from:range.from,p_to:range.to}) : null,
 ]);
 const m=(data??{}) as Metrics;const f=(funnelData??{}) as Funnel;const g=(growthData??null) as Growth|null;
 if(error&&!canObserve)return <section><h2>Dashboard</h2><div className="adminNotice danger">No se pudieron cargar las métricas operativas: {error.message}</div></section>;
 const total=Math.max(1,n(m.users,'total'));const active7=n(m.users,'active7d');const complete=n(m.quality,'profileComplete');const openRisk=n(m.safety,'openReports')+n(m.safety,'pendingAppeals')+n(m.safety,'activeSanctions');
 const rawAccounts=funnelValue(f,'realAccounts');const legacyResidue=funnelValue(f,'legacyRegistrationResidue');const operationalAccounts=funnelValue(f,'operationalAccounts');const privateStarted=funnelValue(f,'privateStarted');const legalConsented=funnelValue(f,'legalConsented');const profilesCreated=funnelValue(f,'profilesCreated');const activeProfiles=funnelValue(f,'activeProfiles');const profiles80Plus=funnelValue(f,'profiles80Plus');const approvedPhotoUsers=funnelValue(f,'usersWithApprovedPhotos');const activeLegalGap=funnelValue(f,'activeWithoutCurrentLegalConsent');
 const legacy=<section className="adminCommandCenter">
   <div className="adminCommandHero"><div><p className="eyebrow">CitaFuego · Centro de mando</p><h2>Operación en tiempo real</h2><p>Usuarios, seguridad, crecimiento y estabilidad en una sola vista. Los chats privados nunca se cargan aquí.</p></div><div className="adminCommandPulse"><span/><b>SISTEMA EN LÍNEA</b><small>Producción · Lima</small></div></div>
   {auth.roles.some(role=>['super_admin','finance','growth','analyst','content'].includes(role))&&<div className="marketingActions">
     <Link className="ctaButton" href="/admin/analytics">Panel de tienda</Link>
     {auth.roles.some(role=>['super_admin','finance','analyst'].includes(role))&&<Link className="ghostButton" href="/admin/merchant/products">Precios y ofertas</Link>}
     <Link className="ghostButton" href="/admin/merchant/ads">Contenido de anuncios</Link>
   </div>}
   <div className="adminCommandGrid">
    <article className="adminTechMetric"><span className="adminTechIcon">◉</span><small>Usuarios reales</small><strong>{value(m.users,'total')}</strong><em>base operativa</em></article>
    <article className="adminTechMetric"><span className="adminTechIcon">↗</span><small>Activos · 7 días</small><strong>{value(m.users,'active7d')}</strong><em>{Math.round(active7/total*100)}% de la base</em></article>
    <article className="adminTechMetric"><span className="adminTechIcon">✓</span><small>Perfil ≥80%</small><strong>{value(m.quality,'profileComplete')}</strong><em>{Math.round(complete/total*100)}% calidad</em></article>
    <article className={`adminTechMetric ${openRisk?'attention':''}`}><span className="adminTechIcon">△</span><small>Señales de riesgo</small><strong>{openRisk}</strong><em>reportes + apelaciones + sanciones</em></article>
   </div>
   <div className="adminTechTelemetry"><div><span>Actividad</span><i style={{width:`${Math.min(100,Math.max(4,active7/total*100))}%`}}/><b>{value(m.users,'active7d')} activos 7d</b></div><div><span>Calidad</span><i style={{width:`${Math.min(100,Math.max(4,complete/total*100))}%`}}/><b>{value(m.quality,'profileComplete')} perfiles completos</b></div><div><span>Seguridad</span><i className={openRisk?'warn':''} style={{width:`${Math.min(100,Math.max(4,100-Math.min(95,openRisk*8)))}%`}}/><b>{openRisk?'Revisión requerida':'Sin alertas abiertas'}</b></div></div>
   {funnelError?<div className="adminNotice warn">El embudo de activación no está disponible: {funnelError.message}</div>:<>
     {activeLegalGap>0?<div className="adminNotice danger">Integridad legal: {activeLegalGap} perfil{activeLegalGap===1?'':'es'} activo{activeLegalGap===1?'':'s'} sin Términos, Privacidad y Datos sensibles en sus versiones vigentes. Requiere corrección antes de considerarlo operativo.</div>:null}
     <div className="adminPanel adminTechPanel">
       <h3>Embudo operativo · registro → confianza</h3>
       <p>Conserva el total bruto para auditoría. La cohorte operativa excluye únicamente registros Email anteriores al despliegue de Cuenta del 18 ago 2026 19:57 UTC que nunca iniciaron sesión, no tienen mapeo de usuario y nunca crearon un perfil. No se elimina ninguna cuenta. El consentimiento exige las versiones vigentes de Términos + Privacidad + Datos sensibles; las fotos cuentan solo cuando están aprobadas.</p>
       <div className="adminSignalList">
         <span>Cuentas no administrativas · bruto <b>{rawAccounts.toLocaleString('es-PE')}</b></span>
         <span>Registros históricos incompletos <b>{legacyResidue.toLocaleString('es-PE')}</b></span>
         <span>Cohorte operativa actual <b>{operationalAccounts.toLocaleString('es-PE')}</b></span>
       </div>
       <div className="adminSignalList">
         <span>1 · Datos privados iniciados <b>{privateStarted.toLocaleString('es-PE')} · {pct(privateStarted,operationalAccounts)}%</b></span>
         <span>2 · Consentimiento legal vigente <b>{legalConsented.toLocaleString('es-PE')} · {pct(legalConsented,operationalAccounts)}%</b></span>
         <span>3 · Perfil creado <b>{profilesCreated.toLocaleString('es-PE')} · {pct(profilesCreated,operationalAccounts)}%</b></span>
         <span>4 · Perfil activo <b>{activeProfiles.toLocaleString('es-PE')} · {pct(activeProfiles,operationalAccounts)}%</b></span>
         <span>5 · Perfil ≥80% <b>{profiles80Plus.toLocaleString('es-PE')} · {pct(profiles80Plus,operationalAccounts)}%</b></span>
         <span>6 · Foto aprobada <b>{approvedPhotoUsers.toLocaleString('es-PE')} · {pct(approvedPhotoUsers,operationalAccounts)}%</b></span>
       </div>
     </div>
   </>}
   <div className="adminMetricGrid adminMetricGridCompact"><div className="adminMetric"><small>Nuevos · 24 h</small><strong>{value(m.users,'new24h')}</strong></div><div className="adminMetric"><small>Nuevos · 7 días</small><strong>{value(m.users,'new7d')}</strong></div><div className="adminMetric"><small>Nuevos · 30 días</small><strong>{value(m.users,'new30d')}</strong></div><div className="adminMetric"><Link href="/admin/users?inactive=90"><small>3 meses sin iniciar sesión</small><strong>{value(m.users,'inactive90d')}</strong></Link></div></div>
   <div className="adminSplit"><div className="adminPanel adminTechPanel"><h3>Ciclo de vida de cuentas</h3><div className="adminSignalList"><span>Nunca iniciaron sesión <b>{value(m.users,'neverSignedIn')}</b></span><span>Inactivos · política {m.inactivePolicyDays??90}d <b>{value(m.users,'inactivePolicy')}</b></span><span>Eliminación solicitada <b>{value(m.users,'deletionRequested')}</b></span><span>Eliminados <b>{value(m.users,'deleted')}</b></span></div><div className="adminActions"><Link href="/admin/users?inactive=90">Revisar inactivos</Link>{auth.roles.includes('super_admin')?<Link href="/admin/operations">Configuración y eliminación</Link>:null}</div></div><div className="adminPanel adminTechPanel"><h3>Confianza y seguridad</h3><div className="adminSignalList"><span>Fotos pendientes <b>{value(m.safety,'pendingPhotos')}</b></span><span>Reportes abiertos <b>{value(m.safety,'openReports')}</b></span><span>Apelaciones pendientes <b>{value(m.safety,'pendingAppeals')}</b></span><span>Sanciones activas <b>{value(m.safety,'activeSanctions')}</b></span></div></div></div>
   <div className="adminSplit"><div className="adminPanel adminTechPanel"><h3>Calidad de usuario</h3><p>Perfil ≥80%: <b>{value(m.quality,'profileComplete')}</b> · Selfie: <b>{value(m.quality,'selfieVerified')}</b> · Identidad: <b>{value(m.quality,'identityVerified')}</b> · Teléfono: <b>{value(m.quality,'phoneVerified')}</b></p></div><div className="adminPanel adminTechPanel"><h3>Engagement · 7 días</h3><p>Likes: <b>{value(m.engagement,'likes7d')}</b> · Matches: <b>{value(m.engagement,'matches7d')}</b> · Mensajes: <b>{value(m.engagement,'messages7d')}</b></p></div></div>
   <div className="adminPanel adminTechPanel"><h3>Crecimiento · Directorio público · Tráfico real</h3><p>Los contadores de impresiones y visitas solo crecen con eventos verificados (visibilidad ≥50% durante ≥1 s, deduplicados por sesión); no hay tráfico simulado.</p>
    <div className="adminMetricGrid adminMetricGridCompact">
     <div className="adminMetric"><small>Nuevos · 24h/7d/30d</small><strong>{growthValue(g,'registrations','new24h')} / {growthValue(g,'registrations','new7d')} / {growthValue(g,'registrations','new30d')}</strong></div>
     <div className="adminMetric"><small>Perfiles públicos aprobados</small><strong>{growthValue(g,'directory','approvedPublic')}</strong></div>
     <div className="adminMetric"><small>En revisión de directorio</small><strong>{growthValue(g,'directory','pendingReview')}</strong></div>
     <div className="adminMetric"><small>Impresiones · 7d / 30d</small><strong>{growthValue(g,'traffic','impressions7d')} / {growthValue(g,'traffic','impressions30d')}</strong></div>
     <div className="adminMetric"><small>Visitas a perfiles · 7d / 30d</small><strong>{growthValue(g,'traffic','visits7d')} / {growthValue(g,'traffic','visits30d')}</strong></div>
     <div className="adminMetric"><small>Favoritos guardados</small><strong>{growthValue(g,'traffic','favoritesTotal')}</strong></div>
     <div className="adminMetric"><small>Fotos / videos pendientes</small><strong>{growthValue(g,'moderation','pendingPhotos')} / {growthValue(g,'moderation','pendingVideos')}</strong></div>
     <div className="adminMetric"><small>Reportes abiertos</small><strong>{growthValue(g,'moderation','openReports')}</strong></div>
     <div className="adminMetric"><small>Impulsos activos (72h/168h)</small><strong>{growthValue(g,'boost','activeEntitlements')}</strong></div>
     <div className="adminMetric"><small>Referidos calificados · 30d</small><strong>{growthValue(g,'boost','referralQualified30d')}</strong></div>
     <div className="adminMetric"><small>Órdenes · 30d (cobradas)</small><strong>{growthValue(g,'payments','orders30d')} ({growthValue(g,'payments','captured30d')})</strong></div>
    </div>
   </div>
   {auth.roles.includes('super_admin')?<div className="adminPanel adminDangerZone"><h3>Cola de eliminación</h3><p>Pendientes: <b>{value(m.deletionJobs,'pending')}</b> · Listos para finalizar: <b>{value(m.deletionJobs,'due')}</b>. La inactividad nunca elimina cuentas automáticamente.</p><Link className="adminButton danger" href="/admin/operations">Abrir zona de operaciones</Link></div>:null}
 </section>;
 const hasRole=(allowed:string[])=>allowed.some(role=>auth.roles.includes(role as typeof auth.roles[number]));
 const reviewTasks=[
   {label:'Fotos pendientes',count:error?null:n(m.safety,'pendingPhotos'),href:'/admin/photos',detail:'Revisar fotografías pendientes de moderación.',allowed:['super_admin','trust_safety']},
   {label:'Reportes abiertos',count:error?null:n(m.safety,'openReports'),href:'/admin/reports',detail:'Revisar reportes de seguridad activos.',allowed:['super_admin','trust_safety','support']},
   {label:'Apelaciones pendientes',count:error?null:n(m.safety,'pendingAppeals'),href:'/admin/appeals',detail:'Revisar solicitudes pendientes de resolución.',allowed:['super_admin','trust_safety','support']},
   {label:'Eliminación solicitada',count:error?null:n(m.deletionJobs,'pending'),href:'/admin/operations',detail:'Revisar la cola de eliminación con autorización.',allowed:['super_admin']},
 ].filter(task=>hasRole(task.allowed)).map(({label,count,href,detail})=>({label,count,href,detail}));
 return canObserve ? <>
   <Observatory initial={(observatory?.data ?? null) as ObservatoryData|null} initialRange={range} roles={auth.roles} reviewTasks={reviewTasks}/>
   <details className="admin-legacy-details"><summary>Operación administrativa y seguridad</summary>{legacy}</details>
 </> : legacy;
}
