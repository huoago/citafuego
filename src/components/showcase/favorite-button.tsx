'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function FavoriteButton({ targetId, initialFavorited = false }: { targetId: string; initialFavorited?: boolean }) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch('/api/profiles/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: targetId }),
      });
      if (!response.ok) {
        if (response.status === 401) router.push(`/iniciar-sesion?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      const data = (await response.json().catch(() => null)) as { favorited?: boolean } | null;
      setFavorited(Boolean(data?.favorited));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="favoriteButton" onClick={toggle} disabled={busy} aria-pressed={favorited} aria-label={favorited ? 'Quitar de favoritos' : 'Añadir a favoritos'}>
      <span aria-hidden="true">{favorited ? '♥' : '♡'}</span> {favorited ? 'En favoritos' : 'Guardar'}
    </button>
  );
}
