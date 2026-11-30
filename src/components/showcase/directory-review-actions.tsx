'use client';

import { useState } from 'react';

export function DirectoryReviewActions({ userId, initialStatus }: { userId: string; initialStatus: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(status: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/directory/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, status }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? 'No se pudo actualizar');
        return;
      }
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done) return <span className="adminDone">Actualizado</span>;
  return (
    <span className="adminActions">
      <button type="button" disabled={busy || initialStatus === 'approved'} onClick={() => act('approved')}>Aprobar</button>
      <button type="button" disabled={busy || initialStatus === 'rejected'} onClick={() => act('rejected')}>Rechazar</button>
      <button type="button" disabled={busy || initialStatus === 'hidden'} onClick={() => act('hidden')}>Ocultar</button>
      {error ? <small role="alert">{error}</small> : null}
    </span>
  );
}
