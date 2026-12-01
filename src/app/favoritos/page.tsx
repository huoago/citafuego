import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { publicMetadata } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { signMediaPaths } from '@/lib/showcase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Mis favoritos — CitaFuego',
    description: 'Tus perfiles personales favoritos en CitaFuego.',
    path: '/favoritos',
  }),
  robots: { index: false, follow: false, noarchive: true },
};

type FavoriteRow = { id: string; handle: string; displayName: string; city: string | null; district: string | null; verified: boolean; photoUrl: string | null };

export default async function FavoritosPage() {
  const me = await getAuthenticatedUserId();
  if (!me) {
    return <main className="directoryPage">
      <header className="directoryHeader">
        <p className="eyebrow">Favoritos · CitaFuego</p>
        <h1>Guarda los perfiles que te gustan</h1>
        <p className="lead">Inicia sesión para guardar perfiles personales y encontrarlos después en un solo lugar.</p>
      </header>
      <div className="marketingActions"><Link className="ctaButton" href="/iniciar-sesion">Iniciar sesión</Link><Link className="ghostButton" href="/registro">Crear mi perfil gratis</Link></div>
    </main>;
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_my_profile_favorites');
  const rawRows = (Array.isArray(data) ? (data as Record<string, unknown>[]) : []).map((row) => ({
    id: String(row.id ?? ''),
    handle: String(row.handle ?? ''),
    displayName: String(row.displayName ?? ''),
    city: (row.city as string | null) ?? null,
    district: (row.district as string | null) ?? null,
    verified: Boolean(row.verified),
    photoPath: typeof row.photoUrl === 'string' ? String(row.photoUrl) : null,
  }));
  const signed = await signMediaPaths(rawRows.map((r) => r.photoPath), 'profile-photos');
  const rows = rawRows.map(({ photoPath, ...rest }) => ({
    ...rest,
    photoUrl: photoPath ? (signed.get(photoPath) ?? null) : null,
  })) as FavoriteRow[];

  return <main className="directoryPage">
    <header className="directoryHeader">
      <p className="eyebrow">Favoritos · CitaFuego</p>
      <h1>Mis favoritos</h1>
    </header>
    {rows.length ? (
      <div className="directoryGrid" data-directory-grid>
        {rows.map((row) => (
          <article className="directoryCard" key={row.id}>
            <Link className="directoryCardLink" href={`/perfil/${row.handle}`}>
              <div className="directoryCardMedia">
                {row.photoUrl ? <Image src={row.photoUrl} alt={`Foto de ${row.displayName}`} fill sizes="(max-width: 620px) 50vw, 25vw" unoptimized /> : <div className="directoryCardPlaceholder" aria-hidden="true">{row.displayName.slice(0, 1).toUpperCase()}</div>}
                {row.verified ? <span className="directoryCardBadge verified">✓ Verificado</span> : null}
              </div>
              <div className="directoryCardBody">
                <h2>{row.displayName}</h2>
                {row.district || row.city ? <p className="directoryCardLocation">⌖ {[row.district, row.city].filter(Boolean).join(', ')}</p> : null}
              </div>
            </Link>
          </article>
        ))}
      </div>
    ) : <div className="directoryEmpty" data-directory-empty><h2>Todavía no guardaste perfiles</h2><p>Explora el directorio y toca Guardar en los perfiles que te interesen.</p><Link className="ctaButton" href="/explorar">Explorar perfiles</Link></div>}
  </main>;
}
