import { profilesEnabled } from '@/lib/features/profiles';
import { ProfilesComingSoon } from '@/components/public/profiles-coming-soon';
import Image from 'next/image';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';
import { AgeDeclarationCard } from '@/components/showcase/age-declaration-card';
import Link from 'next/link';
import { notFound,redirect } from 'next/navigation';
import { z } from 'zod';
import { getAuthenticatedUserId } from '@/lib/auth/server';
import { getSocialProfile,getStories,getPublicIdentityDetails } from '@/lib/social/server';
import { getBlogFeed } from '@/lib/blog/server';
import { recordProfileView } from '@/lib/recommendations/signals';
import { resolveProfileHandle,getProfileHandleFor,getPublicProfileShowcase } from '@/lib/showcase/server';
import { BlogCard } from '@/components/blog/blog-card';
import { DirectoryProfileGallery } from '@/components/profile/directory-profile-gallery';
import { FollowButton } from '@/components/social/follow-button';
import { ReportContentButton } from '@/components/social/report-content-button';
import { StoryCard } from '@/components/stories/story-card';
import { TrustMark } from '@/components/profile/trust-mark';
import { ProfileVisitTracker } from '@/components/commercial/profile-visit-tracker';
import { FavoriteButton } from '@/components/showcase/favorite-button';
import { ShareProfileButton } from '@/components/showcase/share-profile-button';

const promptLabels:Record<string,string>={plan_ideal:'Mi plan ideal es…',me_gana:'Me conquistas si…',domingo:'Un domingo perfecto…',viaje:'Un viaje que tengo pendiente…',obsesion:'Ahora mismo me obsesiona…',primera_cita:'Para una primera cita prefiero…'};
const identityLabels:Record<string,string>={heterosexual:'Heterosexual',gay:'Gay',lesbian:'Lesbiana',bisexual:'Bisexual',pansexual:'Pansexual',asexual:'Asexual',demisexual:'Demisexual',queer:'Queer',questioning:'Explorando',monogamous:'Monogamia',open_relationship:'Relación abierta',polyamorous:'Poliamor',non_monogamous:'No monogamia',single:'Soltería',exploring:'Explorando',dating:'Citas',relationship:'Relación',friendship:'Amistad',casual:'Algo casual',conversation:'Conversación',events:'Eventos',travel:'Viajes',kink_friendly:'Kink-friendly',slow_dating:'Slow dating',long_term:'Largo plazo'};
const intentLabels:Record<string,string>={serious:'Relación seria',meet_people:'Conocer gente',casual:'Algo casual',friendship:'Amistad',open_to_see:'Abierto/a a ver qué surge'};
const displayValue=(value:string|null|undefined,fallback='No indicado')=>value?.trim()||fallback;
export const dynamic='force-dynamic';

function GuestShowcase({handle,profile}:{handle:string;profile:NonNullable<Awaited<ReturnType<typeof getPublicProfileShowcase>>>}){
  const photos=(profile.photos??[]).filter((p):p is {id:string;url:string;position:number;primary:boolean}=>Boolean(p.url));
  const videos=(profile.videos??[]).filter((v):v is {id:string;url:string}=>Boolean(v.url));
  const location=[profile.district,profile.city].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · ')||'Perú';
  return <section className="pkProfilePage" data-social-profile-v23 data-showcase-guest>
    <div className="pkProfileHero">
      {photos.length?<DirectoryProfileGallery photos={photos.map(p=>({id:p.id,url:p.url,position:p.position,primary:p.primary}))} name={profile.displayName??handle} lastActiveLabel="Perfil público"/>:null}
      <aside className="pkProfileCard">
        <p className="pkProfileEyebrow">Perfil público · CitaFuego</p>
        <div className="pkNameRow"><h1>{profile.displayName??handle}</h1>{profile.verified?<TrustMark hasPhoto={photos.length>0} verified/>:<TrustMark hasPhoto={photos.length>0} verified={false}/>}</div>
        {profile.handle?<p className="pkHandle">@{profile.handle}</p>:null}
        <p className="pkLocation">⌖ {location}</p>
        {profile.age!=null?<p className="pkLocation">Edad pública · {profile.age} años</p>:null}
        <section className="pkProfileAbout" aria-labelledby="profile-about-guest-title">
          <p className="pkProfileEyebrow">Sobre esta persona</p>
          <h2 id="profile-about-guest-title">{profile.displayName??'Perfil'}</h2>
          <p className="pkBioGuest">{profile.bio||'Esta persona todavía no añadió una presentación.'}</p>
        </section>
        {profile.interests?.length?<div className="chips">{profile.interests.map((item,index)=><span className="chip" key={`${item}-${index}`}>{item}</span>)}</div>:null}
        <div className="pkQuickFacts" aria-label="Resumen del perfil">
          {profile.occupation?<span>{profile.occupation}</span>:null}
          {profile.languages?.length?<span>{profile.languages.join(' · ')}</span>:null}
          <span>{profile.isBoosted?'Destacado':'Perfil verificado o público'}</span>
        </div>
        <div className="pkStats" aria-label="Actividad social">
          <span><strong>{profile.followers??0}</strong><span>Seguidores</span></span>
          <span><strong>{profile.favorites??0}</strong><span>Favoritos</span></span>
        </div>
        <div className="pkProfileActions" id="profile-actions">
          <Link className="pkNativeContactButton" href={`/iniciar-sesion?next=${encodeURIComponent(`/perfil/${handle}`)}`}>Inicia sesión para seguir</Link>
          <Link className="pkNativeContactButton" href="/registro">Crea tu perfil gratis</Link>
          <ShareProfileButton/>
        </div>
        <p className="pkSafetyNote">Este perfil fue publicado por su titular. No envíes dinero ni compartas datos sensibles. CitaFuego es una plataforma de perfiles personales, no de servicios.</p>
      </aside>
    </div>
    <section className="pkSection">
      <div className="pkSectionHeader"><h2>Galería</h2><span>{photos.length} fotos públicas</span></div>
      {photos.length?<div className="pkGalleryGrid">{photos.map((photo,index)=><div className="pkGalleryItem" key={photo.id}><Image src={photo.url} alt={`Foto ${index+1} de ${profile.displayName??handle}`} fill sizes="(max-width: 620px) 50vw, 30vw" unoptimized/>{photo.primary?<span>Principal</span>:null}</div>)}</div>:<p className="pkEmpty">Este perfil todavía no añadió fotos públicas.</p>}
    </section>
    {videos.length?<section className="pkSection"><div className="pkSectionHeader"><h2>Videos</h2><span>{videos.length} videos públicos</span></div><div className="pkGalleryGrid">{videos.map((video)=><div className="pkGalleryItem" key={video.id}><video src={video.url} controls preload="metadata" playsInline/></div>)}</div></section>:null}
  </section>;
}

export default async function Page({params}:{params:Promise<{handle:string}>}){
  if (!profilesEnabled) return <ProfilesComingSoon/>;
  const {handle:slug}=await params;
  if (!(await hasAgeDeclaration())) return <main className="directoryPage"><AgeDeclarationCard returnPath={`/perfil/${encodeURIComponent(slug)}`}/></main>;
  const me=await getAuthenticatedUserId();
  let targetId:string|null=slug;
  if(z.string().uuid().safeParse(slug).success){
    const canonical=await getProfileHandleFor(targetId);
    if(canonical&&canonical!==slug)redirect(`/perfil/${canonical}`);
  } else {
    targetId=await resolveProfileHandle(slug);
    if(!targetId)notFound();
  }
  if(me&&targetId===me)redirect('/perfil');

  if(!me){
    const resolvedHandle=z.string().uuid().safeParse(slug).success?((await getProfileHandleFor(targetId))??slug):slug;
    const showcase=await getPublicProfileShowcase(resolvedHandle);
    if(!showcase||!showcase.visible)notFound();
    return <GuestShowcase handle={resolvedHandle} profile={showcase}/>;
  }

  const userId=targetId;
  await recordProfileView(userId);
  const[bundle,posts,stories,identity]=await Promise.all([getSocialProfile(userId),getBlogFeed(userId,30),getStories(userId),getPublicIdentityDetails(userId)]);
  if(!bundle)notFound();
  const p=bundle.profile;
  const publicPhotos=bundle.photos.filter(photo=>photo.url);
  const hasPhoto=publicPhotos.length>0;
  const trustLabel=p.verified?'Foto real verificada':hasPhoto?'Fotos aprobadas':'Perfil sin foto verificada';
  const location=[p.district,p.city].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · ')||'Lima, Perú';
  const lastActiveLabel=p.lastActiveAt?`Actividad · ${new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(p.lastActiveAt))}`:'Actividad no publicada';
  const activityShortLabel=p.lastActiveAt?'Actividad reciente':'Actividad privada';
  const identityItems=identity?[...(identity.pronouns?[identity.pronouns]:[]),...identity.sexualOrientations.map(x=>identityLabels[x]??x),...identity.relationshipStyles.map(x=>identityLabels[x]??x),...identity.desires.map(x=>identityLabels[x]??x)]:[];

  return <section className="pkProfilePage" data-social-profile-v23>
    <ProfileVisitTracker profileId={userId}/>
    <div className="pkProfileHero">
      <DirectoryProfileGallery photos={bundle.photos} name={p.displayName} lastActiveLabel={lastActiveLabel}/>

      <aside className="pkProfileCard">
        <p className="pkProfileEyebrow">Perfil social · CitaFuego</p>
        <div className="pkNameRow"><h1>{p.displayName}</h1><TrustMark hasPhoto={hasPhoto} verified={p.verified}/></div>
        {bundle.handle?<p className="pkHandle">@{bundle.handle}</p>:null}
        <p className="pkLocation">⌖ {location}</p>
        <div className="pkTrustLine"><span aria-hidden="true">✓</span><strong>{trustLabel}</strong></div>
        <div className="pkQuickFacts" aria-label="Resumen del perfil">
          <span>{intentLabels[p.intent]??p.intent}</span>
          {p.genderIdentity?<span>{p.genderIdentity}</span>:null}
          {p.occupation?<span>{p.occupation}</span>:null}
          {p.heightCm?<span>{p.heightCm} cm</span>:null}
          {p.languages.length?<span>{p.languages.join(' · ')}</span>:null}
        </div>

        <section className="pkDecisionBlock" aria-labelledby="profile-summary-title" data-profile-key-facts>
          <div className="pkDecisionHeading"><p className="pkProfileEyebrow">En breve</p><h2 id="profile-summary-title">Lo esencial antes de conectar</h2></div>
          <div className="pkDecisionGrid">
            <div><small>Busca</small><strong>{intentLabels[p.intent]??p.intent}</strong></div>
            <div><small>Zona</small><strong>{displayValue(p.district,p.city||'Lima')}</strong></div>
            <div><small>Confianza</small><strong>{trustLabel}</strong></div>
            <div><small>Actividad</small><strong>{activityShortLabel}</strong></div>
          </div>
        </section>

        <section className="pkContact" id="profile-contact" aria-labelledby="contact-title">
          <p className="pkProfileEyebrow">Contacto</p>
          <h2 id="contact-title">Sigue a {p.displayName} dentro de CitaFuego</h2>
          <p className="pkContactLead">CitaFuego es una plataforma de perfiles personales. Los canales de contacto externos no se publican. Usa Seguir y Guardar para mantener a esta persona en tus listas.</p>
          <p className="pkSafetyNote">Nunca envíes dinero ni compartas claves, códigos o documentos sensibles. Puedes reportar o bloquear si algo no se siente seguro.</p>
        </section>

        <section className="pkProfileAbout" aria-labelledby="profile-about-title">
          <p className="pkProfileEyebrow">Sobre mí</p>
          <h2 id="profile-about-title">Conoce a {p.displayName}</h2>
          <p className="pkBio">{p.bio||'Esta persona todavía no añadió una presentación.'}</p>
        </section>

        <div className="pkProfileActions" id="profile-actions"><FollowButton targetId={userId} initialFollowing={bundle.viewerFollows} initialFollowers={bundle.followers} showCount={false}/><FavoriteButton targetId={userId}/><ShareProfileButton/><ReportContentButton type="profile" contentId={userId} label="Reportar perfil"/></div>
      </aside>
    </div>

    <nav className="pkMobileActions" aria-label="Acciones rápidas del perfil" data-mobile-contact-toolbar>
      <a className="pkMobileAction primary" href="#profile-actions">Seguir</a>
      <a className="pkMobileAction secondary" href="#profile-actions">Guardar</a>
    </nav>

    <div className="pkStats" aria-label="Actividad social">
      <Link href={`/perfil/${bundle.handle??userId}/seguidores`}><strong>{bundle.followers}</strong><span>Seguidores</span></Link>
      <Link href={`/perfil/${bundle.handle??userId}/seguidos`}><strong>{bundle.following}</strong><span>Siguiendo</span></Link>
      <span><strong>{bundle.isMatch?'✓':'—'}</strong><span>{bundle.isMatch?'Match':'Sin Match'}</span></span>
      <span><strong>{bundle.activeStories}</strong><span>Stories activas</span></span>
    </div>

    <div className="pkLowerGrid">
      <section className="pkSection">
        <div className="pkSectionHeader"><h2>Datos principales</h2><span>{location}</span></div>
        <div className="pkInfoGrid">
          <div className="pkInfoItem"><small>Intención</small><strong>{intentLabels[p.intent]??p.intent}</strong></div>
          <div className="pkInfoItem"><small>Distrito</small><strong>{displayValue(p.district,p.city||'Lima')}</strong></div>
          <div className="pkInfoItem"><small>Ocupación</small><strong>{displayValue(p.occupation)}</strong></div>
          <div className="pkInfoItem"><small>Estatura</small><strong>{p.heightCm?`${p.heightCm} cm`:'No indicada'}</strong></div>
          <div className="pkInfoItem"><small>Idiomas</small><strong>{p.languages.length?p.languages.join(', '):'No indicados'}</strong></div>
          <div className="pkInfoItem"><small>Estado de confianza</small><strong>{trustLabel}</strong></div>
        </div>
      </section>

      <section className="pkSection">
        <div className="pkSectionHeader"><h2>Identidad y preferencias</h2><span>Información compartida</span></div>
        {identityItems.length?<div className="chips">{identityItems.map((item,index)=><span className="chip" key={`${item}-${index}`}>{item}</span>)}</div>:<p className="pkEmpty">Esta persona no publicó más información de identidad o preferencias.</p>}
        {identity?.languages.length?<p className="muted">Idiomas preferidos: {identity.languages.join(', ')}</p>:null}
        {bundle.followsViewer?<p className="muted">Esta persona te sigue.</p>:null}
      </section>
    </div>

    <section className="pkSection">
      <div className="pkSectionHeader"><h2>Galería</h2><span>{publicPhotos.length} fotos públicas</span></div>
      {publicPhotos.length?<div className="pkGalleryGrid">{publicPhotos.map((photo,index)=><div className="pkGalleryItem" key={photo.id}><Image src={photo.url!} alt={`Foto ${index+1} de ${p.displayName}`} fill sizes="(max-width: 620px) 50vw, 30vw" unoptimized/>{photo.primary?<span>Principal</span>:null}</div>)}</div>:<p className="pkEmpty">Este perfil todavía no añadió fotos públicas.</p>}
    </section>

    {bundle.prompts.length?<section className="pkSection"><div className="pkSectionHeader"><h2>Conoce más</h2><span>{bundle.prompts.length} respuestas</span></div><div className="promptPublicGrid">{bundle.prompts.map(pr=><article key={pr.slot}><small>{promptLabels[pr.promptKey]??pr.promptKey}</small><p>{pr.answer}</p></article>)}</div></section>:null}

    {stories.length?<section className="pkSection"><div className="pkSectionHeader"><h2>Stories</h2><Link href={`/stories/${stories[0].storyId}`}>Ver todas</Link></div><div className="storyFeed compact">{stories.slice(0,3).map(s=><StoryCard key={s.storyId} story={s} currentUserId={me}/>)}</div></section>:null}

    <section className="pkSection"><div className="pkSectionHeader"><h2>Publicaciones visibles para ti</h2><span>{posts.length}</span></div>{posts.length?<div className="blogFeed">{posts.map(post=><BlogCard key={post.postId} post={post} currentUserId={me}/>)}</div>:<p className="pkEmpty">No hay publicaciones que puedas ver.</p>}</section>
  </section>;
}
