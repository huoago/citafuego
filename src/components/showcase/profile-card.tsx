import Image from 'next/image';
import Link from 'next/link';
import type { ShowcaseCard } from '@/lib/showcase/server';

export function ProfileCard({ profile }: { profile: ShowcaseCard }) {
  const location = [profile.district, profile.city].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ');
  return (
    <article className="directoryCard" data-profile-card>
      <Link className="directoryCardLink" href={`/perfil/${profile.handle}`}>
        <div className="directoryCardMedia">
          {profile.photoUrl ? (
            <Image src={profile.photoUrl} alt={`Foto de perfil de ${profile.displayName}`} fill sizes="(max-width: 620px) 50vw, 25vw" unoptimized />
          ) : (
            <div className="directoryCardPlaceholder" aria-hidden="true">{profile.displayName.slice(0, 1).toUpperCase()}</div>
          )}
          {profile.isBoosted ? <span className="directoryCardBadge boosted">Promocionado</span> : profile.verified ? <span className="directoryCardBadge verified">✓ Verificado</span> : null}
        </div>
        <div className="directoryCardBody">
          <div className="directoryCardTitleRow">
            <h2>{profile.displayName}</h2>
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
            <span>Ver página personal</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
