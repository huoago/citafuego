import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { publicMetadata } from '@/lib/seo';
import { GoogleContinueLink } from '@/components/auth/google-continue-link';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = publicMetadata({
  title: 'Invita y gana 3 días de visibilidad',
  description: 'Invita a una persona adulta a CitaFuego. Cuando complete un registro válido, recibirás 3 días de impulso gratis para tu perfil.',
  path: '/invite',
});

export default async function InviteLandingPage() {
  const userId = await getAuthenticatedUserId();
  if (userId) redirect('/invitar');
  return <main className="commercialPage inviteLanding">
    <section className="commercialHero">
      <p className="eyebrow">Invita y gana · CitaFuego</p>
      <h1>Invita a un amigo y gana 3 días de mayor visibilidad GRATIS.</h1>
      <p className="commercialLead">Comparte tu enlace. Cuando tu amigo complete un registro válido, recibirás 3 días de impulso para tu perfil.</p>
      <div className="commercialGuestCta"><Link className="ctaButton" href="/registro">Crear mi cuenta</Link><GoogleContinueLink/><Link className="ghostButton" href="/iniciar-sesion?next=%2Finvitar">Ya tengo cuenta</Link><small>Solo para mayores de 18 años.</small></div>
    </section>
    <section className="commercialExplain">
      <article><h2>Qué cuenta como invitación válida</h2><p>Una cuenta nueva, adulta, con perfil completo, al menos una foto aprobada, identidad o correo verificado y una acción real en la plataforma. Después hay 24 horas de observación y una revisión antifraude.</p></article>
      <article><h2>Qué recibes</h2><p>72 horas de impulso para tu perfil, con un peso de recomendación de 1.5× dentro de candidatos compatibles. Se añaden a tu cola y no borran el tiempo pagado.</p></article>
      <article><h2>Límites</h2><p>Hasta 5 recompensas por mes natural (15 días gratis). Cada recompensa debe activarse en los 30 días siguientes a su aprobación. No se permiten auto-invitaciones, cuentas duplicadas ni dispositivos compartidos.</p></article>
    </section>
    <section className="commercialFinePrint"><h2>Sin atajos</h2><p>No compramos seguidores, no enviamos mensajes masivos y no contamos clics o registros vacíos como invitaciones. Las recompensas se revisan con datos reales y pueden ser rechazadas o revocadas si hay abuso.</p><p><Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link> · <Link href="/help">Ayuda</Link></p></section>
  </main>;
}
