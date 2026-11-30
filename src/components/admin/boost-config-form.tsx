'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

type ConfigItem = { key: string; value: unknown; description: string; immutable?: boolean };

export function BoostConfigForm({ items }: { items: ConfigItem[] }) {
  const router = useRouter();
  const editable = useMemo(() => items.filter((item) => !item.immutable), [items]);
  const [key, setKey] = useState(editable[0]?.key ?? '');
  const current = editable.find((item) => item.key === key);
  const [value, setValue] = useState(String(current?.value ?? ''));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  function changeKey(next: string) {
    setKey(next);
    setValue(String(editable.find((item) => item.key === next)?.value ?? ''));
    setMessage('');
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const numeric = current && typeof current.value === 'number';
    const parsed = numeric ? Number(value) : value === 'true';
    const response = await fetch('/api/admin/boost-config', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ key, value: parsed, reason }),
    }).catch(() => null);
    const data = await response?.json().catch(() => ({})) as { error?: string } | undefined;
    setBusy(false);
    if (!response?.ok) {
      setMessage(data?.error === 'forbidden' ? 'Tu rol no puede modificar esta configuración.' : 'No se pudo guardar el cambio.');
      return;
    }
    setReason('');
    setMessage('Configuración guardada y auditada.');
    router.refresh();
  }

  if (!editable.length) return <p className="muted">No hay parámetros editables.</p>;

  return <form className="adminPanel boostConfigForm" onSubmit={submit}>
    <h3>Cambiar parámetro operativo</h3>
    <p className="muted">El precio de US$1.99 y las duraciones de 168/72 horas son inmutables desde el panel. Cada cambio queda en el registro de auditoría.</p>
    <div className="adminFormGrid">
      <label>Parámetro<select value={key} onChange={(event) => changeKey(event.target.value)}>{editable.map((item) => <option key={item.key} value={item.key}>{item.key}</option>)}</select></label>
      <label>Valor<input value={value} onChange={(event) => setValue(event.target.value)} required inputMode={typeof current?.value === 'number' ? 'decimal' : 'text'} /></label>
      <label>Motivo<input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={500} required placeholder="Motivo operativo verificable" /></label>
    </div>
    <p className="muted">{current?.description}</p>
    <button className="adminButton" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y auditar'}</button>
    {message ? <p role="status">{message}</p> : null}
  </form>;
}
