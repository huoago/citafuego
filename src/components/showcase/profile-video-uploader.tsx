'use client';

import { useState } from 'react';

export function ProfileVideoUploader({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      // Use the storage upload start flow: the app uploads through Supabase
      // storage directly, then registers the pending video for review.
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      const path = `${userId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
      const { error: uploadError } = await supabase.storage.from('profile-videos').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) {
        setError('No se pudo subir el video. El almacenamiento de videos aún no está disponible o el archivo no es válido.');
        return;
      }
      const response = await fetch('/api/profile/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string; detail?: string } | null;
        setError(body?.error === 'db_unavailable' ? 'El registro de videos todavía no está disponible: la base de datos no tiene aplicada la migración de videos.' : 'No se pudo registrar el video.');
        return;
      }
      setMessage('Video subido. Quedará en revisión antes de mostrarse en tu página pública.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="softPanel">
      <strong>Video de vida</strong>
      <p>Sube un video corto (MP4/WebM, máx. 50 MB) que muestre tus intereses o estilo de vida. Se revisa antes de publicarse y nunca se muestra si es rechazado.</p>
      <label className="fileButton">
        {busy ? 'Subiendo…' : 'Elegir video'}
        <input type="file" accept="video/mp4,video/webm" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.currentTarget.value = ''; }} />
      </label>
      {message ? <p className="savedNote" role="status">{message}</p> : null}
      {error ? <p className="errorNote" role="alert">{error}</p> : null}
    </div>
  );
}
