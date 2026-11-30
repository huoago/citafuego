import Link from 'next/link';
import { ProfileCard } from '@/components/showcase/profile-card';
import type { ShowcaseCard } from '@/lib/showcase/server';

export function DirectoryGrid({ profiles, emptyCta = '/registro', emptyTitle, emptyText }: { profiles: ShowcaseCard[]; emptyCta?: string; emptyTitle?: string; emptyText?: string }) {
  if (!profiles.length) {
    return (
      <div className="directoryEmpty" data-directory-empty>
        <h2>{emptyTitle ?? 'Todavía no hay perfiles públicos en esta zona'}</h2>
        <p>{emptyText ?? 'Sé la primera persona en crear tu página personal en esta área. Los perfiles se publican después de pasar la revisión de fotos y contenido.'}</p>
        <Link className="ctaButton" href={emptyCta}>Crear mi perfil gratis</Link>
      </div>
    );
  }
  return <div className="directoryGrid" data-directory-grid>{profiles.map((profile) => <ProfileCard key={profile.id} profile={profile} />)}</div>;
}
