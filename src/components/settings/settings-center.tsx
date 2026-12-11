'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { NotificationPreferences } from '@/components/settings/notification-preferences';
import styles from './settings-center.module.css';

type ModuleId = 'cuenta' | 'perfil' | 'privacidad' | 'compras' | 'notificaciones';

type Props = {
  username: string;
  email: string | null;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  completenessPct: number;
  completenessHints: string[];
  astroSign: { name: string; emoji: string; key: string } | null;
};

const MODULES: { id: ModuleId; icon: string; title: string; copy: string }[] = [
  { id: 'cuenta', icon: '🔒', title: 'Cuenta y seguridad', copy: 'Correo, teléfono, contraseña y sesiones' },
  { id: 'perfil', icon: '👤', title: 'Perfil social · 18+', copy: 'Datos visibles, fotos y verificación' },
  { id: 'privacidad', icon: '👁️', title: 'Privacidad y descubrimiento', copy: 'Visibilidad, distancia y bloqueos' },
  { id: 'compras', icon: '📦', title: 'Compras y descargas', copy: 'Tus productos digitales y preferencias' },
  { id: 'notificaciones', icon: '🔔', title: 'Notificaciones', copy: 'Canales y tipos de aviso' },
];

function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  const head = user.slice(0, 2);
  const tail = user.slice(-1);
  return `${head}***${tail}@${domain}`;
}

export function SettingsCenter({ username, email, emailVerified, phone, phoneVerified, completenessPct, completenessHints, astroSign }: Props) {
  const [active, setActive] = useState<ModuleId>('cuenta');

  return (
    <div className={styles.wrap}>
      <nav className={styles.sidebar} aria-label="Módulos de configuración">
        {MODULES.map((m) => (
          <button key={m.id} type="button" className={`${styles.tab} ${active === m.id ? styles.active : ''}`} onClick={() => setActive(m.id)} aria-current={active === m.id ? 'page' : undefined}>
            <span className={styles.tabIcon} aria-hidden="true">{m.icon}</span>
            <span className={styles.tabLabel}><strong>{m.title}</strong><small>{m.copy}</small></span>
          </button>
        ))}
      </nav>

      <div className={styles.mobileTabs} role="tablist" aria-label="Módulos de configuración">
        {MODULES.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={active === m.id} className={`${styles.mobileTab} ${active === m.id ? styles.active : ''}`} onClick={() => setActive(m.id)}>{m.title}</button>
        ))}
      </div>

      <div className={styles.content}>
        {active === 'cuenta' && <AccountCard username={username} email={email} emailVerified={emailVerified} phone={phone} phoneVerified={phoneVerified} />}
        {active === 'perfil' && <ProfileCard completenessPct={completenessPct} completenessHints={completenessHints} astroSign={astroSign} />}
        {active === 'privacidad' && <PrivacyCard />}
        {active === 'compras' && <PurchasesCard />}
        {active === 'notificaciones' && <NotificationsCard />}
      </div>
    </div>
  );
}

function AccountCard({ username, email, emailVerified, phone, phoneVerified }: { username: string; email: string | null; emailVerified: boolean; phone: string | null; phoneVerified: boolean }) {
  const [cooldown, setCooldown] = useState(0);
  const [resendMsg, setResendMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown((c) => c - 1), 1000); return () => clearTimeout(t); }, [cooldown]);

  async function resendEmail() {
    if (cooldown > 0 || !email || busy) return;
    setBusy(true); setResendMsg('');
    const s = createClient();
    const { error } = await s.auth.resend({ type: 'signup', email });
    setBusy(false);
    if (error) { setResendMsg('No pudimos reenviar el código. Inténtalo más tarde.'); return; }
    setCooldown(60); setResendMsg('Reenviamos el enlace de verificación a tu correo.');
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}><h2>Cuenta y seguridad</h2><small>Zona de control de acceso</small></div>

      <div className={styles.card}>
        <h3>Correo de la cuenta</h3>
        <p className={styles.hint}>Nombre de cuenta: <code>{username}</code></p>
        {email ? (
          <p><span className={emailVerified ? `${styles.badge} ${styles.ok}` : `${styles.badge} ${styles.warn}`}>{emailVerified ? '✓ Verificado' : 'No verificado'}</span> <span className={styles.masked}>{maskEmail(email)}</span></p>
        ) : <p className={styles.hint}>No tienes un correo vinculado.</p>}
        {!emailVerified && email && (
          <div>
            <button className="ctaButton" type="button" disabled={busy || cooldown > 0} onClick={() => void resendEmail()}>{busy ? 'Enviando…' : cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Enviar código de verificación'}</button>
            {resendMsg && <p className={styles.hint} role="status">{resendMsg}</p>}
          </div>
        )}
        <Link className="ghostButton" href="/ajustes/cuenta">Cambiar contraseña y recuperación →</Link>
      </div>

      <div className={styles.card}>
        <h3>Teléfono</h3>
        {phone ? (
          <p><span className={phoneVerified ? `${styles.badge} ${styles.ok}` : `${styles.badge} ${styles.warn}`}>{phoneVerified ? '✓ Verificado' : 'No verificado'}</span> {phone}</p>
        ) : <p className={styles.hint}>Verifica tu número (+51) para ganar confianza y puntos.</p>}
        <Link className="ghostButton" href="/perfil/verificacion-telefono">Verificar teléfono →</Link>
      </div>

      <div className={styles.card}>
        <h3>Sesiones y zona de peligro</h3>
        <p className={styles.hint}>Revisa los dispositivos con acceso y cierra sesión en los que no reconozcas.</p>
        <Link className="ghostButton" href="/seguridad">Gestionar sesiones y seguridad →</Link>
      </div>

      <DangerZone />
    </section>
  );
}

function DangerZone() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function doDelete() {
    if (typed !== 'ELIMINAR') return;
    setBusy(true); setMsg('');
    const r = await fetch('/api/auth/account/delete', { method: 'POST' }).catch(() => null);
    setBusy(false);
    if (!r?.ok) { setMsg('No pudimos eliminar la cuenta. Inténtalo de nuevo.'); return; }
    await createClient().auth.signOut();
    router.push('/'); router.refresh();
  }

  return (
    <div className={styles.card} style={{ borderColor: '#fecaca' }}>
      <h3>Zona de peligro</h3>
      {!confirming ? (
        <button className="dangerLogoutButton" type="button" onClick={() => setConfirming(true)}>Eliminar cuenta permanentemente</button>
      ) : (
        <div>
          <p className={styles.hint}>Esta acción es irreversible: tu perfil se anonimiza y deja de ser visible. Los comprobantes históricos se conservan por obligación legal. Escribe <strong>ELIMINAR</strong> para confirmar.</p>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="ELIMINAR" aria-label="Escribe ELIMINAR para confirmar" />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="dangerLogoutButton" type="button" disabled={busy || typed !== 'ELIMINAR'} onClick={() => void doDelete()}>{busy ? 'Eliminando…' : 'Confirmar eliminación'}</button>
            <button className="ghostButton" type="button" onClick={() => { setConfirming(false); setTyped(''); }}>Cancelar</button>
          </div>
          {msg && <p className={styles.hint} role="status">{msg}</p>}
        </div>
      )}
    </div>
  );
}

function ProfileCard({ completenessPct, completenessHints, astroSign }: { completenessPct: number; completenessHints: string[]; astroSign: { name: string; emoji: string; key: string } | null }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}><h2>Perfil social · 18+</h2><small>Lo que otros ven de ti</small></div>
      <div className={styles.progress}>
        <span>Tu perfil está al <strong>{completenessPct}%</strong></span>
        <div className={styles.bar} role="progressbar" aria-valuenow={completenessPct} aria-valuemin={0} aria-valuemax={100}><div className={styles.barFill} style={{ width: `${completenessPct}%` }} /></div>
      </div>
      {completenessHints.length > 0 && <p className={styles.hint}>{completenessHints.join(' · ')}</p>}
      {astroSign && (
        <div className={styles.card} style={{ borderColor: 'var(--line, #e3e7ec)' }}>
          <h3>Tu signo y tu espacio</h3>
          <p>{astroSign.emoji} <strong>{astroSign.name}</strong> · Muestra tu signo en el perfil y explora tu estudio.</p>
          <div className="settingsList routedSettings">
            <Link className="settingsRoute" href={`/astro/signos/${astroSign.key}`}><span><strong>Ver tu signo</strong><small>Astrología y cultura</small></span><b aria-hidden="true">›</b></Link>
            <Link className="settingsRoute" href="/estudio"><span><strong>Estudio (mascota 3D)</strong><small>Logros y nivel de tu dragón</small></span><b aria-hidden="true">›</b></Link>
          </div>
        </div>
      )}
      <div className="settingsList routedSettings">
        <Link className="settingsRoute" href="/onboarding?edit=1"><span><strong>Datos básicos y ubicación</strong><small>Nombre, edad, género, orientación y distrito</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/fotos"><span><strong>Galería (1–6 fotos o videos)</strong><small>Sube, ordena y elige tu foto principal</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/identidad"><span><strong>Identidad, intereses y etiquetas</strong><small>Pronombres, idiomas y estilo de vida</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/prompts"><span><strong>Preguntas del perfil</strong><small>Añade respuestas para mostrar más de ti</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/verificacion-identidad"><span><strong>Verificación facial (selfie)</strong><small>Consigue la marca de confianza azul</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/whatsapp"><span><strong>WhatsApp</strong><small>Número y visibilidad de contacto</small></span><b aria-hidden="true">›</b></Link>
      </div>
    </section>
  );
}

function PrivacyCard() {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}><h2>Privacidad y descubrimiento</h2><small>Controla quién te ve e interactúa</small></div>
      <DiscoveryVisibility />
      <div className="settingsList routedSettings">
        <Link className="settingsRoute" href="/seguridad/preferencias"><span><strong>Quién puede contactarme</strong><small>Prefiere solo perfiles verificados</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/seguridad"><span><strong>Bloqueos</strong><small>Gestiona personas bloqueadas y reportes</small></span><b aria-hidden="true">›</b></Link>
      </div>
    </section>
  );
}

function DiscoveryVisibility() {
  const [hidden, setHidden] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    fetch('/api/profile/visibility').then((r) => (r.ok ? r.json() : null)).then((j) => { if (live && j) setHidden(Boolean(j.hidden)); }).catch(() => {}).finally(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, []);

  async function toggle(value: boolean) {
    setHidden(value); setMsg('');
    const r = await fetch('/api/profile/visibility', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hidden: value }) }).catch(() => null);
    setMsg(r?.ok ? (value ? 'Tu perfil ya no aparece en Descubrir.' : 'Tu perfil vuelve a ser visible en Descubrir.') : 'No pudimos guardar el cambio.');
  }

  return (
    <div className={styles.card} style={{ borderColor: 'var(--line, #e3e7ec)' }}>
      <h3>Visibilidad en Descubrir</h3>
      <label className="checkboxRow" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input type="checkbox" checked={hidden} disabled={!loaded} onChange={(e) => void toggle(e.target.checked)} />
        <span>Ocultar mi perfil del directorio público (puedes seguir usando herramientas y productos)</span>
      </label>
      <p className={styles.hint}>Cuando está oculto, tu perfil no aparece en Explorar ni en las búsquedas por ciudad, pero tu cuenta y tus datos se conservan.</p>
      {msg && <p className={styles.hint} role="status">{msg}</p>}
    </div>
  );
}

function PurchasesCard() {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}><h2>Compras y descargas</h2><small>Tus productos digitales y preferencias</small></div>
      <div className="settingsList routedSettings">
        <Link className="settingsRoute" href="/tienda"><span><strong>Mis productos digitales</strong><small>Descargas, regalos electrónicos y recibos</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/guardados"><span><strong>Guardados</strong><small>Contenido que conservaste</small></span><b aria-hidden="true">›</b></Link>
        <Link className="settingsRoute" href="/perfil/mas"><span><strong>Idioma y moneda</strong><small>ES / EN / PT / 简体中文</small></span><b aria-hidden="true">›</b></Link>
      </div>
    </section>
  );
}

function NotificationsCard() {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}><h2>Notificaciones</h2><small>Canales y tipos de aviso</small></div>
      <NotificationPreferences />
      <div className="settingsList routedSettings" style={{ marginTop: 16 }}>
        <Link className="settingsRoute" href="/notificaciones"><span><strong>Historial de actividad</strong><small>Revisa avisos recientes</small></span><b aria-hidden="true">›</b></Link>
      </div>
    </section>
  );
}
