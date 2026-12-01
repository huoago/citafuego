import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { privateMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'Moderación — Administración CitaFuego' };

type QueueRow = { id: string; kind: string; refId: string | null; userId: string | null; status: string; riskFlags: string[]; note: string | null; createdAt: string };

export default async function ModerationAdminPage() {
  const me = await getAuthenticatedUserId();
  if (!me) redirect('/iniciar-sesion');
  const supabase = await createClient();
  const [{ data, error }, { data: videoData }] = await Promise.all([
    supabase.rpc('admin_list_moderation_queue', { p_status: 'pending' }),
    supabase.rpc('admin_list_pending_videos'),
  ]);
  const rows = (Array.isArray(data) ? (data as Record<string, unknown>[]) : []).map((row) => ({
    id: String(row.id ?? ''),
    kind: String(row.kind ?? ''),
    refId: row.refId ? String(row.refId) : null,
    userId: row.userId ? String(row.userId) : null,
    status: String(row.status ?? ''),
    riskFlags: Array.isArray(row.riskFlags) ? row.riskFlags.map(String) : [],
    note: row.note ? String(row.note) : null,
    createdAt: String(row.createdAt ?? ''),
  })) as QueueRow[];
  const videos = (Array.isArray(videoData) ? (videoData as Record<string, unknown>[]) : []).map((row) => ({
    id: String(row.id ?? ''),
    displayName: String(row.displayName ?? ''),
    storagePath: String(row.storagePath ?? ''),
    createdAt: String(row.createdAt ?? ''),
  }));

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Cola de moderación</h1></div>
    {error ? <p className="adminError" role="alert">Solo los administradores pueden ver esta página. {String(error.message)}</p> : null}
    {!rows.length ? <p className="adminEmpty">No hay elementos pendientes de revisión.</p> : (
      <table className="adminTable">
        <thead><tr><th>Fecha</th><th>Tipo</th><th>Referencia</th><th>Usuario</th><th>Riesgos</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td>{row.createdAt}</td><td>{row.kind}</td><td>{row.refId ?? '—'}</td><td>{row.userId ? row.userId.slice(0, 8) : '—'}</td><td>{row.riskFlags.join(', ') || '—'}</td></tr>)}</tbody>
      </table>
    )}
    <p className="adminHint">La revisión (aprobar, rechazar, escalar) y el registro de auditoría se ejecutan mediante RPC de administrador, nunca con escritura directa de cliente.</p>
    <h2>Videos pendientes</h2>
    {!videos.length ? <p className="adminEmpty">No hay videos pendientes.</p> : (
      <table className="adminTable">
        <thead><tr><th>Fecha</th><th>Persona</th><th>Archivo</th></tr></thead>
        <tbody>{videos.map((video) => <tr key={video.id}><td>{video.createdAt}</td><td>{video.displayName}</td><td>{video.storagePath}</td></tr>)}</tbody>
      </table>
    )}
    <p><Link href="/admin">Volver a administración</Link></p>
  </main>;
}
