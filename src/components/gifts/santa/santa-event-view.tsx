'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ResultEmailDraft } from '@/components/gifts/result-email-draft';
import { santaApi, santaLocal, type SantaAdmin, type SantaEvent, type SantaResult } from '@/lib/gifts/santa-client';

const wishFields = [
  ['likes', 'Lo que me gusta'],
  ['dislikes', 'Lo que no me gusta'],
  ['favorite_colors', 'Colores favoritos'],
  ['interests', 'Intereses'],
  ['notes', 'Notas'],
] as const;

function formatDate(date: string) {
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date(date));
}

export function SantaEventView({ slug }: { slug: string }) {
  const [event, setEvent] = useState<SantaEvent | null>(null);
  const [token, setToken] = useState('');
  const [newCode, setNewCode] = useState('');
  const [name, setName] = useState('');
  const [result, setResult] = useState<SantaResult | null>(null);
  const [organizerCode, setOrganizerCode] = useState('');
  const [admin, setAdmin] = useState<SantaAdmin | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wish, setWish] = useState({ likes: '', dislikes: '', favorite_colors: '', interests: '', notes: '' });
  const [notice, setNotice] = useState('');
  const pendingJoin = useRef('');

  useEffect(() => {
    let ignore = false;
    void santaApi.getPublic(slug).then((value) => {
      if (ignore) return;
      setEvent(value);
      const stored = santaLocal().getParticipantToken(slug);
      if (stored) setToken(stored);
    }).catch(() => { if (!ignore) setError('No se pudo cargar esta invitación.'); });
    return () => { ignore = true; };
  }, [slug]);

  async function loadResult(value: string) {
    const data = await santaApi.myResult(slug, value);
    if (!data.found) throw Error('invalid_token');
    santaLocal().setParticipantToken(slug, value);
    setToken(value);
    setResult(data);
  }

  async function open() {
    setBusy(true); setError(''); setNotice('');
    try {
      await loadResult(token.trim());
    } catch { setError('No pudimos abrir el resultado con ese código. Compruébalo y vuelve a intentarlo.'); }
    finally { setBusy(false); }
  }

  async function join() {
    if (!name.trim() || busy) return;
    setBusy(true); setError('');
    const local = santaLocal();
    if (!pendingJoin.current) pendingJoin.current = Array.from(crypto.getRandomValues(new Uint8Array(24)), (number) => number.toString(16).padStart(2, '0')).join('');
    const code = pendingJoin.current;
    try {
      await santaApi.joinEvent(slug, name.trim(), code);
      local.setParticipantToken(slug, code);
      setToken(code);
      setNewCode(code);
      await loadResult(code);
    } catch { setError('No se pudo completar la inscripción. Comprueba si la inscripción sigue abierta e inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }

  async function saveWish() {
    setBusy(true); setError(''); setNotice('');
    try {
      await santaApi.wishlistUpsert(slug, token, {
        p_likes: wish.likes, p_dislikes: wish.dislikes, p_favorite_colors: wish.favorite_colors,
        p_interests: wish.interests, p_notes: wish.notes,
      });
      setNotice('Tu lista de deseos se guardó. Solo la verá quien deba darte un regalo.');
    } catch { setError('No pudimos guardar la lista de deseos.'); }
    finally { setBusy(false); }
  }

  async function manage(draw = false) {
    const code = organizerCode.trim();
    setBusy(true); setError(''); setNotice('');
    try {
      if (draw) {
        await santaApi.draw(slug, code);
        setNotice('El sorteo se completó. Cada participante puede abrir su resultado privado.');
      }
      const info = await santaApi.adminView(slug, code);
      setAdmin(info);
      santaLocal().setAdminToken(slug, code);
      if (draw) setEvent(await santaApi.getPublic(slug));
    } catch {
      setError(draw ? 'No se pudo realizar el sorteo. Confirma que hay al menos tres participantes y que las exclusiones sean compatibles.' : 'No se pudo abrir el panel con esa clave.');
    } finally { setBusy(false); }
  }

  return <main className="legalPage">
    <p><Link href="/gifts/amigo-secreto">CitaFuego Gifts · Amigo Secreto</Link></p>
    <h1>{event?.name ?? 'Invitación de Amigo Secreto'}</h1>
    {event?.description && <p>{event.description}</p>}
    {event?.organizerNickname && <p>Organiza {event.organizerNickname} · {event.participantCount ?? 0} participantes</p>}
    {event?.exchangeDate && <p>Fecha de intercambio · {formatDate(event.exchangeDate)}</p>}
    {event?.budgetMax != null && <p>Presupuesto sugerido · {event.budgetCurrency} {event.budgetMin != null ? event.budgetMin + ' – ' : ''}{event.budgetMax}</p>}
    {event?.drawDate && <p>Sorteo automático a partir del {formatDate(event.drawDate)}. La revisión se realiza una vez al día.</p>}
    {event?.found === false && <p>La invitación no está disponible.</p>}
    {error && <p className="formError" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {newCode && <p className="giftTokenBox">Guarda tu código personal para volver a consultar el resultado · <code>{newCode}</code></p>}
    {!result && event?.found && <>
      {event.canJoin && <form className="giftPanel" onSubmit={(submit) => { submit.preventDefault(); void join(); }}>
        <h2>Únete al intercambio</h2>
        <label>Nombre para el intercambio<input value={name} maxLength={60} onChange={(change) => setName(change.target.value)} required /></label>
        <button className="ctaButton" type="submit" disabled={busy || !name.trim()}>Inscribirme</button>
      </form>}
      <form className="giftPanel" onSubmit={(submit) => { submit.preventDefault(); void open(); }}>
        <h2>Consulta tu resultado secreto</h2>
        <label>Código personal<input type="password" value={token} onChange={(change) => setToken(change.target.value)} autoComplete="off" /></label>
        <button className="ghostButton" type="submit" disabled={busy || token.trim().length < 10}>Ver mi resultado</button>
        {token.trim().length >= 10 && <button className="giftShareBtn" type="button" onClick={() => { setToken(''); pendingJoin.current = ''; }}>Usar otro código</button>}
      </form>
      <details className="giftPanel" onToggle={(toggle) => {
        if (toggle.currentTarget.open && !organizerCode) setOrganizerCode(santaLocal().getAdminToken(slug) ?? '');
      }}>
        <summary>Organizar el intercambio</summary>
        <label>Clave de administración<input type="password" value={organizerCode} onChange={(change) => { setOrganizerCode(change.target.value); setAdmin(null); }} autoComplete="off" /></label>
        <button className="ghostButton" disabled={busy || organizerCode.trim().length < 10} onClick={() => manage()}>Abrir panel</button>
        {admin && <>
          <p>{admin.participants?.length ?? 0} inscritos · {admin.status === 'drawn' ? 'Sorteo realizado' : 'Sorteo pendiente'}</p>
          <ul>{admin.participants?.map((participant, i) => <li key={i}>{participant.name}</li>)}</ul>
          {admin.status === 'open' && admin.drawMode !== 'scheduled' && <button className="ctaButton" disabled={busy || (admin.participants?.length ?? 0) < 3} onClick={() => manage(true)}>Realizar sorteo privado</button>}
        </>}
      </details>
    </>}
    {result && <>
      <section className="giftPanel giftSecretCard">
        {result.drawn ? <>
          <h2>Debes regalar a {result.receiverName}</h2>
          {result.receiverWishlist && <dl>{wishFields.map(([key, label]) => typeof result.receiverWishlist?.[key] === 'string' && result.receiverWishlist?.[key] ? <div key={key}><dt>{label}</dt><dd>{String(result.receiverWishlist[key])}</dd></div> : null)}</dl>}
        </> : <>
          <h2>El sorteo sigue pendiente</h2>
          <p>Puedes preparar tu lista de deseos y volver a consultar el resultado con tu código.</p>
          <button className="ghostButton" disabled={busy} onClick={open}>Actualizar resultado</button>
        </>}
        <button className="giftShareBtn" type="button" onClick={() => { setResult(null); setNewCode(''); setToken(''); pendingJoin.current = ''; }}>Cerrar mi resultado</button>
        {result.drawn && <ResultEmailDraft subject="Tu Amigo Secreto · CitaFuego Gifts"
          body={'Tu resultado está listo. Abre https://citafuego.com/gifts/amigo-secreto/e/'+slug+' e ingresa tu código personal.'}/>}
      </section>
      <form className="giftPanel" onSubmit={(submit) => { submit.preventDefault(); void saveWish(); }}>
        <h2>Tu lista de deseos</h2>
        {wishFields.map(([key, label]) => <label key={key}>{label}<input value={wish[key]} maxLength={200} onChange={(change) => setWish((previous) => ({ ...previous, [key]: change.target.value }))} /></label>)}
        <button className="ctaButton" type="submit" disabled={busy}>Guardar lista de deseos</button>
      </form>
    </>}
    <p><Link href="/gifts/amigo-secreto">Crear otro Amigo Secreto</Link></p>
  </main>;
}
