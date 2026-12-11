import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin/auth';
import { SettingsCenter } from '@/components/settings/settings-center';
import { SettingsClient,type UiPreferences } from '@/components/settings/settings-client';

const defaultLayout:UiPreferences['module_layout']=[
  {id:'completion',colSpan:2,rowSpan:1,visible:true},
  {id:'social',colSpan:2,rowSpan:1,visible:true},
  {id:'bio',colSpan:2,rowSpan:1,visible:true},
  {id:'handle',colSpan:1,rowSpan:1,visible:true},
  {id:'shortcuts',colSpan:1,rowSpan:2,visible:true},
];
const SettingLink=({href,title,copy}:{href:string;title:string;copy:string})=><Link className="settingsRoute" href={href}><span><strong>{title}</strong><small>{copy}</small></span><b aria-hidden="true">›</b></Link>;

export const dynamic='force-dynamic';

export default async function Page(){
  const supabase=await createClient();
  const{data:{user}}=await supabase.auth.getUser();
  if(!user)redirect('/iniciar-sesion');
  const[{data},adminContext,{data:profile},photosQuery]=await Promise.all([
    supabase.from('user_ui_preferences').select('theme,custom_background,module_layout').eq('user_id',user.id).maybeSingle(),
    requireAdmin(['super_admin','trust_safety','support','finance','analyst']),
    supabase.from('profiles').select('display_name,profile_completion').eq('id',user.id).maybeSingle(),
    supabase.from('profile_photos').select('id',{count:'exact',head:true}).eq('user_id',user.id).eq('status','approved'),
  ]);
  const activeRoles=adminContext?.roles??[];
  const isSuperAdmin=activeRoles.includes('super_admin');
  const isAnyAdmin=activeRoles.length>0;
  const emailVerified=Boolean(user.email_confirmed_at);
  const phoneVerified=Boolean(user.phone_confirmed_at);
  const baseCompletion=typeof profile?.profile_completion==='number'?Math.min(100,Math.max(0,profile.profile_completion)):0;
  const photoCount=photosQuery.count??0;
  const verificationBonus=(emailVerified?10:0)+(phoneVerified?15:0);
  const completenessPct=Math.min(100,baseCompletion+verificationBonus);
  const hints:string[]=[];
  if(!phoneVerified)hints.push('Verifica tu teléfono +15%');
  if(!emailVerified)hints.push('Verifica tu correo +10%');
  if(photoCount<3)hints.push('Sube 3 fotos aprobadas +10%');
  const initial:UiPreferences={
    theme:typeof data?.theme==='string'?data.theme:'noche',
    custom_background:typeof data?.custom_background==='string'?data.custom_background:null,
    module_layout:Array.isArray(data?.module_layout)?data.module_layout as UiPreferences['module_layout']:defaultLayout,
  };
  return <section className="settingsCenter">
    <div className="pageHeader settingsTitleRow"><div><p className="eyebrow">Tu espacio, tus reglas</p><h1>Configuración</h1><p className="muted">Cuenta, perfil, privacidad, compras y notificaciones en un solo lugar.</p></div><Link className="ghostButton" href="/perfil">← Perfil</Link></div>

    <SettingsCenter
      username={user.email ?? profile?.display_name ?? 'usuario'}
      email={user.email ?? null}
      emailVerified={emailVerified}
      phone={user.phone ?? null}
      phoneVerified={phoneVerified}
      completenessPct={completenessPct}
      completenessHints={hints}
    />

    {isAnyAdmin?<section className="settingsSection"><header><div><h2>Administración</h2><p>Herramientas operativas visibles solo para personal autorizado.</p></div></header><div className="settingsList routedSettings">
      <SettingLink href="/admin" title="Panel administrativo" copy={`Roles activos: ${activeRoles.join(', ')}`}/>
      <SettingLink href="/admin/photos" title="Revisión de fotos" copy="Aprobar, retener o rechazar contenido"/>
      <SettingLink href="/admin/reports" title="Reportes" copy="Investigar denuncias y aplicar medidas"/>
      {isSuperAdmin?<SettingLink href="/admin/access" title="Administradores temporales" copy="Conceder y revocar roles con caducidad"/>:null}
      {isSuperAdmin?<SettingLink href="/admin/integrations" title="Publicidad y pagos" copy="Configurar proveedores y credenciales seguras"/>:null}
      {isSuperAdmin?<SettingLink href="/admin/audit" title="Auditoría" copy="Revisar acciones administrativas"/>:null}
    </div></section>:null}

    <SettingsClient initial={initial}/>

    <section className="settingsSection accountExitSection"><header><div><h2>Sesión</h2><p>Puedes cerrar esta sesión sin eliminar tu cuenta ni tus datos.</p></div></header><form action="/api/auth/logout" method="post"><button type="submit" className="dangerLogoutButton">Salir de esta cuenta</button></form></section>
  </section>;
}
