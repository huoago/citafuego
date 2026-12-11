'use client';
import { useEffect, useState } from 'react';

type ChannelPrefs = { in_app: boolean; email: boolean; push: boolean };
type Prefs = Record<string, ChannelPrefs>;

const DEFAULTS: Prefs = {
  likes: { in_app: true, email: false, push: true },
  matches: { in_app: true, email: true, push: true },
  chats: { in_app: true, email: false, push: true },
  transactions: { in_app: true, email: true, push: false },
  security: { in_app: true, email: true, push: true },
};

const CATEGORIES: { id: string; label: string; note?: string }[] = [
  { id: 'likes', label: 'Nuevos Me gusta' },
  { id: 'matches', label: 'Nuevos matches' },
  { id: 'chats', label: 'Mensajes nuevos' },
  { id: 'transactions', label: 'Regalos y compras' },
  { id: 'security', label: 'Alertas de seguridad', note: 'El correo de seguridad está siempre activo.' },
];
const CHANNELS: { id: keyof ChannelPrefs; label: string }[] = [
  { id: 'in_app', label: 'En la app' },
  { id: 'email', label: 'Correo' },
  { id: 'push', label: 'Push' },
];

export function NotificationPreferences() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    fetch('/api/notifications/preferences')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live && j?.prefs) setPrefs({ ...DEFAULTS, ...(j.prefs as Prefs) }); })
      .catch(() => {})
      .finally(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, []);

  async function toggle(category: string, channel: keyof ChannelPrefs, value: boolean) {
    if (category === 'security' && channel === 'email') return; // forced on
    const next: Prefs = { ...prefs, [category]: { ...prefs[category], [channel]: value } };
    setPrefs(next); setMsg('');
    const r = await fetch('/api/notifications/preferences', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(next) }).catch(() => null);
    setMsg(r?.ok ? 'Preferencias guardadas.' : 'No pudimos guardar las preferencias.');
  }

  return (
    <div className="notifMatrix" role="grid" aria-label="Preferencias de notificación">
      <div className="notifRow notifHead">
        <span>Tipo</span>
        {CHANNELS.map((c) => <span key={c.id}>{c.label}</span>)}
      </div>
      {CATEGORIES.map((cat) => (
        <div className="notifRow" key={cat.id} role="row">
          <span><strong>{cat.label}</strong>{cat.note && <small>{cat.note}</small>}</span>
          {CHANNELS.map((c) => {
            const checked = prefs[cat.id]?.[c.id] ?? false;
            const forced = cat.id === 'security' && c.id === 'email';
            return (
              <label key={c.id} className="notifToggle">
                <input type="checkbox" checked={checked} disabled={forced || !loaded} onChange={(e) => void toggle(cat.id, c.id, e.target.checked)} />
                <span aria-hidden="true">{forced ? '•' : ''}</span>
              </label>
            );
          })}
        </div>
      ))}
      {msg && <p className="giftHint" role="status">{msg}</p>}
    </div>
  );
}
