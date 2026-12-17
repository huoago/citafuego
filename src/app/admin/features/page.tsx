import {Preview} from '@/components/showroom/preview';
import {designs} from '@/components/showroom/models';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { getModuleStates, MODULE_KEYS } from '@/lib/features/modules';
import { getPaypalReadiness } from '@/lib/paypal/config';
import { privateMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'Módulos y feature flags — Administración CitaFuego' };

const LABELS: Record<string, string> = {
  SWIPE_ENABLED: 'Descubrir / Swipe (legado)',
  AI_MATCH_ENABLED: 'AI Match (legado)',
  CHAT_ENABLED: 'Chat privado (legado)',
  VIDEO_CALLS_ENABLED: 'Video llamadas (legado)',
  SHOWCASE_DIRECTORY_ENABLED: 'Directorio de perfiles personales (V1.0)',
  VIDEO_UPLOAD_ENABLED: 'Subida de videos de vida (V1.1)',
  PAID_BOOST_ENABLED: 'Promoción pagada BOOST_7D (V1.3)',
  REFERRAL_BOOST_ENABLED: 'Invitación y recompensa 72h (V1.2)',
};

export default async function FeaturesAdminPage() {
  const me = await getAuthenticatedUserId();
  if (!me) redirect('/iniciar-sesion');
  const modules = await getModuleStates();
  const paypal = getPaypalReadiness();
  const google = process.env.GOOGLE_LOGIN_ENABLED === 'true';
  const yape = Boolean(process.env.YAPE_MERCHANT_ACCOUNT && process.env.YAPE_VERIFY_SECRET);

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Módulos y feature flags</h1></div>
    <p className="adminHint">Los módulos se controlan en el servidor: una bandera apagada bloquea tanto la interfaz como las API correspondientes. No se muestran botones de funciones que no están realmente disponibles.</p>
    <table className="adminTable">
      <thead><tr><th>Módulo</th><th>Llave</th><th>Estado</th></tr></thead>
      <tbody>{Object.entries(MODULE_KEYS).map(([key, value]) => <tr key={key}><td>{LABELS[key] ?? key}</td><td>{value}</td><td>{modules[key as keyof typeof MODULE_KEYS] ? 'Activado' : 'Desactivado'}</td></tr>)}</tbody>
    </table>
    <h2>Catálogo 3D</h2>
    <p>Estado de la compilación · {process.env.NEXT_PUBLIC_SHOP_3D==='off'?'Desactivado':'Activado'} · NEXT_PUBLIC_SHOP_3D</p>
    <table className="adminTable"><thead><tr><th>SKU</th><th>Modelo</th><th>Color</th><th>Muestra pública</th></tr></thead>
    <tbody>{Object.entries(designs).map(([sku,[model,color]])=><tr key={sku}><td>{sku}</td><td>{model}</td><td>{color}</td><td><Preview sku={sku}/></td></tr>)}</tbody></table>
    <h2>Integraciones externas</h2>
    <table className="adminTable">
      <thead><tr><th>Integración</th><th>Estado</th></tr></thead>
      <tbody>
        <tr><td>Google login</td><td>{google ? 'Configurado' : 'No configurado (google:false)'}</td></tr>
        <tr><td>PayPal (S/6.99)</td><td>{paypal.configured && paypal.webhookConfigured && paypal.merchantConfigured ? 'Configurado' : 'No configurado · compra cerrada'}</td></tr>
        <tr><td>Yape (S/6.99)</td><td>{yape ? 'Credenciales presentes · sin verificar' : 'No configurado · cerrado'}</td></tr>
        <tr><td>Google Pay / Apple Pay</td><td>Cerrados (sin elegibilidad de procesador verificada)</td></tr>
        <tr><td>Search Console / GA4</td><td>No conectados</td></tr>
      </tbody>
    </table>
    <p><Link href="/admin">Volver a administración</Link></p>
  </main>;
}
