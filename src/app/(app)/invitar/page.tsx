import Link from 'next/link';
import QRCode from 'qrcode';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { ReferralShare } from '@/components/growth/referral-share';
import type { ReferralDashboard } from '@/lib/commercial/types';

export const dynamic = 'force-dynamic';

const statusLabel: Record<string, string> = {
  pending: 'En observación',
  qualified: 'Validada · recompensa añadida',
  rejected: 'No cumple los requisitos',
  capped: 'Límite mensual alcanzado',
  fraud: 'Bloqueada por seguridad',
  expired: 'Caducada',
};

export default async function InvitePage() {
  const userId = await getAuthenticatedUserId();
  if (!userId) redirect('/iniciar-sesion?next=%2Finvitar');
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_referral_dashboard');
  if (error || !data) {
    return <section className="referralPage"><div className="pageHeader"><p className="eyebrow">Invita y gana</p><h1>Invita a un amigo</h1><p>El programa de invitaciones todavía no está habilitado en esta base de datos. No se ha concedido ningún beneficio.</p></div><div className="softPanel"><p>Puedes seguir usando CitaFuego con normalidad. Cuando el programa esté activo verás tu enlace, el QR y el estado de cada invitación aquí.</p><Link className="ghostButton" href="/perfil">Volver al perfil</Link></div></section>;
  }
  const dashboard = data as ReferralDashboard;
  let qrDataUrl: string | null = null;
  try {
    qrDataUrl = await QRCode.toDataURL(dashboard.link, { margin: 1, width: 336, errorCorrectionLevel: 'M', color: { dark: '#1a1014', light: '#ffffff' } });
  } catch {
    qrDataUrl = null;
  }

  return <section className="referralPage">
    <div className="pageHeader"><p className="eyebrow">Invita y gana</p><h1>Invita a un amigo y gana 3 días de mayor visibilidad GRATIS.</h1><p>Comparte tu enlace. Cuando tu amigo complete un registro válido, recibirás 3 días de impulso para tu perfil.</p></div>
    <div className="referralHeroGrid">
      <div><ReferralShare url={dashboard.link} qrDataUrl={qrDataUrl}/></div>
      <aside className="referralRulesCard"><p className="eyebrow">Cómo funciona</p><h2>Un registro válido, no un clic</h2><ol><li>Tu amigo abre tu enlace y crea una cuenta nueva de adulto.</li><li>Completa su perfil, sube una foto aprobada y verifica su identidad o correo.</li><li>Usa CitaFuego al menos una vez (like o mensaje real).</li><li>Esperamos 24 horas de observación y revisamos el antifraude.</li></ol><p>La recompensa son 72 horas de impulso. Se activa en tu cola sin quitar tiempo pagado.</p><p>Las invitaciones nuevas que superan la revisión también suman <Link href="/fitness/puntos">puntos de invitación</Link>.</p></aside>
    </div>
    <div className="referralRewardGrid">
      <article><strong>{dashboard.qualified}</strong><span>invitaciones válidas</span></article>
      <article><strong>{dashboard.pending}</strong><span>en observación</span></article>
      <article><strong>{dashboard.rewardDays.toFixed(1)}</strong><span>días ganados</span></article>
      <article><strong>{dashboard.remainingThisMonth}</strong><span>recompensas disponibles este mes</span></article>
    </div>
    <div className="softPanel referralPolicy"><strong>Límites claros</strong><p>Máximo {dashboard.monthlyCap} recompensas por mes natural (hasta {dashboard.monthlyCap * 3} días gratis). Cada recompensa debe activarse dentro de los {dashboard.rules.activationWindowDays} días siguientes a su aprobación. No cuentan auto-invitaciones, cuentas repetidas, dispositivos compartidos ni registros sin uso real. La revisión no se basa solo en la IP y puedes apelar desde <Link href="/help">Ayuda</Link>.</p><p>Las recompensas gratuitas no se acumulan como pesos separados: primero se usa el impulso pagado y el tiempo gratuito queda conservado en la cola.</p></div>
    <div className="referralHistory">
      <div className="boostStatsHeader"><div><h3>Tus invitaciones</h3><p>Solo mostramos el estado, nunca datos personales del invitado.</p></div><Link href="/me/boost">Ver mi impulso</Link></div>
      <div className="adminTableWrap"><table><thead><tr><th>Fecha</th><th>Estado</th><th>Observación</th><th>Recompensa</th></tr></thead><tbody>
        {dashboard.referrals.length ? dashboard.referrals.map((referral) => <tr key={referral.id}><td>{new Date(referral.createdAt).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}</td><td>{statusLabel[referral.status] ?? referral.status}</td><td>{new Date(referral.observationEndsAt).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</td><td>{referral.status === 'qualified' ? '+72 h' : '—'}</td></tr>) : <tr><td colSpan={4}>Todavía no has invitado a nadie. Comparte tu enlace para empezar.</td></tr>}
      </tbody></table></div>
    </div>
  </section>;
}
