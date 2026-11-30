'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { ShowcaseCard } from '@/lib/showcase/server';

function Card({ profile, onOpen }: { profile: ShowcaseCard; onOpen: (url: string) => void }) {
  const location = [profile.district, profile.city].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ');
  return (
    <article className="directoryCard" data-profile-card>
      <div className="directoryCardMedia" role="button" tabIndex={0} onClick={() => profile.photoUrl && onOpen(profile.photoUrl)} onKeyDown={(event) => { if (event.key === 'Enter' && profile.photoUrl) onOpen(profile.photoUrl); }} aria-label={`Ver foto de ${profile.displayName} en pantalla completa`}>
        {profile.photoUrl ? (
          <Image src={profile.photoUrl} alt={`Foto de perfil de ${profile.displayName}`} fill sizes="(max-width: 620px) 50vw, 25vw" unoptimized />
        ) : (
          <div className="directoryCardPlaceholder" aria-hidden="true">{profile.displayName.slice(0, 1).toUpperCase()}</div>
        )}
        {profile.isBoosted ? <span className="directoryCardBadge boosted">Promocionado</span> : profile.verified ? <span className="directoryCardBadge verified">✓ Verificado</span> : null}
      </div>
      <div className="directoryCardBody">
        <div className="directoryCardTitleRow">
          <Link href={`/perfil/${profile.handle}`}><h2>{profile.displayName}</h2></Link>
          {profile.age != null ? <span className="directoryCardAge">{profile.age}</span> : null}
        </div>
        {location ? <p className="directoryCardLocation">⌖ {location}</p> : null}
        {profile.bio ? <p className="directoryCardBio">{profile.bio}</p> : null}
        {profile.interests.length ? (
          <div className="directoryCardTags">{profile.interests.slice(0, 3).map((interest) => <span key={interest} className="chip">{interest}</span>)}</div>
        ) : null}
        <p className="directoryCardMeta">
          <span>{profile.photoCount} foto{profile.photoCount === 1 ? '' : 's'}</span>
          <span aria-hidden="true">·</span>
          <Link href={`/perfil/${profile.handle}`}>Ver página personal</Link>
        </p>
      </div>
    </article>
  );
}

export function DirectoryGridClient({ profiles, emptyTitle, emptyText, emptyCta }: { profiles: ShowcaseCard[]; emptyTitle?: string; emptyText?: string; emptyCta?: string }) {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [lightbox, setLightbox] = useState<string | null>(null);

  if (!profiles.length) {
    return (
      <div className="directoryEmpty" data-directory-empty>
        <h2>{emptyTitle ?? 'Todavía no hay perfiles públicos en esta zona'}</h2>
        <p>{emptyText ?? 'Sé la primera persona en crear tu página personal en esta área. Los perfiles se publican después de pasar la revisión de fotos y contenido.'}</p>
        {emptyCta ? <Link className="ctaButton" href={emptyCta}>Crear mi perfil gratis</Link> : null}
      </div>
    );
  }

  return (
    <div data-directory-view>
      <div className="directoryViewToggle" aria-label="Cambiar vista">
        <button type="button" className={view === 'grid' ? 'active' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Cuadrícula</button>
        <button type="button" className={view === 'list' ? 'active' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button>
      </div>
      <div className={`directoryGrid${view === 'list' ? ' list' : ''}`} data-directory-grid>
        {profiles.map((profile) => <Card key={profile.id} profile={profile} onOpen={setLightbox} />)}
      </div>
      {lightbox ? (
        <div className="directoryLightbox" role="dialog" aria-modal="true" aria-label="Foto en pantalla completa" onClick={() => setLightbox(null)}>
          <button type="button" className="directoryLightboxClose" aria-label="Cerrar" onClick={() => setLightbox(null)}>✕</button>
          <div className="directoryLightboxStage" onClick={(event) => event.stopPropagation()}>
            <Image src={lightbox} alt="Foto en pantalla completa" fill sizes="100vw" unoptimized />
          </div>
        </div>
      ) : null}
    </div>
  );
}
