'use client';

import { useState } from 'react';

type VisibilityState = {
  public_visibility: 'public' | 'authenticated' | 'hidden';
  public_index_enabled: boolean;
  show_age: boolean;
  show_city: boolean;
  show_district: boolean;
};

export function VisibilitySettings({ initial }: { initial: VisibilityState }) {
  const [state, setState] = useState<VisibilityState>(initial);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch('/api/profiles/visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      if (!response.ok) {
        setError('No se pudo guardar. Intenta de nuevo.');
        return;
      }
      setSaved(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="visibilitySettings" aria-label="Visibilidad pública de tu perfil">
      <h2>Visibilidad de tu perfil</h2>
      <p className="muted">Controla quién puede ver tu página personal en el directorio público de CitaFuego. La configuración por defecto solo muestra tu perfil a usuarios con sesión.</p>
      <label className="settingRow">
        <span>Quién puede ver tu página</span>
        <select value={state.public_visibility} onChange={(event) => setState({ ...state, public_visibility: event.target.value as VisibilityState['public_visibility'] })}>
          <option value="public">Público (todos los visitantes)</option>
          <option value="authenticated">Solo usuarios con sesión</option>
          <option value="hidden">Oculto (solo tú)</option>
        </select>
      </label>
      <label className="settingRow">
        <span>Permitir que buscadores indexen tu página</span>
        <input type="checkbox" checked={state.public_index_enabled} onChange={(event) => setState({ ...state, public_index_enabled: event.target.checked })} />
      </label>
      <label className="settingRow">
        <span>Mostrar mi edad públicamente</span>
        <input type="checkbox" checked={state.show_age} onChange={(event) => setState({ ...state, show_age: event.target.checked })} />
      </label>
      <label className="settingRow">
        <span>Mostrar mi ciudad</span>
        <input type="checkbox" checked={state.show_city} onChange={(event) => setState({ ...state, show_city: event.target.checked })} />
      </label>
      <label className="settingRow">
        <span>Mostrar mi distrito</span>
        <input type="checkbox" checked={state.show_district} onChange={(event) => setState({ ...state, show_district: event.target.checked })} />
      </label>
      <button type="button" className="ctaButton" onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar visibilidad'}</button>
      {saved ? <p className="savedNote" role="status">Guardado correctamente.</p> : null}
      {error ? <p className="errorNote" role="alert">{error}</p> : null}
    </section>
  );
}
