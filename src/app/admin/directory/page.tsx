import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { privateMetadata } from '@/lib/seo';
import { DirectoryReviewActions } from '@/components/showcase/directory-review-actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { ...privateMetadata, title: 'Revisión de directorio — Administración CitaFuego' };

type Row = { id: string; displayName: string; handle: string; city: string | null; district: string | null; bio: string; status: string; version: number; photos: number };

export default async function DirectoryAdminPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const me = await getAuthenticatedUserId();
  if (!me) redirect('/iniciar-sesion');
  const { estado } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_get_directory_queue', { p_status: estado ?? 'pending' });
  const rows = (Array.isArray(data) ? (data as Record<string, unknown>[]) : []).map((row) => ({
    id: String(row.id ?? ''),
    displayName: String(row.displayName ?? ''),
    handle: String(row.handle ?? ''),
    city: row.city ? String(row.city) : null,
    district: row.district ? String(row.district) : null,
    bio: String(row.bio ?? ''),
    status: String(row.status ?? ''),
    version: Number(row.version ?? 0),
    photos: Number(row.photos ?? 0),
  })) as Row[];

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Revisión de perfiles del directorio</h1></div>
    <p className="adminHint">Solo los perfiles con estado «approved» entran al directorio público, a la búsqueda, a las ciudades y a la indexación. Cualquier cambio de contenido devuelve el perfil a «pending» automáticamente.</p>
    <nav className="adminTabs"><Link href="/admin/directory?estado=pending">Pendientes</Link><Link href="/admin/directory?estado=approved">Aprobados</Link><Link href="/admin/directory?estado=rejected">Rechazados</Link></nav>
    {error ? <p className="adminError" role="alert">Solo administradores: {String(error.message)}</p> : null}
    {!rows.length ? <p className="adminEmpty">No hay perfiles en esta cola.</p> : (
      <table className="adminTable">
        <thead><tr><th>Nombre</th><th>Handle</th><th>Zona</th><th>Fotos</th><th>v</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td>{row.displayName}</td><td>@{row.handle}</td><td>{[row.district, row.city].filter(Boolean).join(', ') || '—'}</td><td>{row.photos}</td><td>{row.version}</td><td>{row.status}</td><td><DirectoryReviewActions userId={row.id} initialStatus={row.status}/></td></tr>)}</tbody>
      </table>
    )}
    <p><Link href="/admin">Volver a administración</Link></p>
  </main>;
}
