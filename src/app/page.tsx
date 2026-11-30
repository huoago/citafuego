/* eslint-disable @next/next/no-html-link-for-pages */
import {HomeDirectoryEnhancements} from '@/components/public/HomeDirectoryEnhancements';
import {GoogleContinueLink} from '@/components/auth/google-continue-link';
import {PublicDirectoryPreview} from '@/components/showcase/public-directory-preview';
import {publicMetadata} from '@/lib/seo';
import type {Metadata} from 'next';
import styles from './home.module.css';

export const metadata:Metadata=publicMetadata({
  title:'Perfiles personales en Perú y Lima | Descubre personas reales | CitaFuego',
  description:'Descubre personas, historias y estilos de vida en Lima y Perú. Crea tu página personal gratis con fotos revisadas, intereses y controles de privacidad.',
  path:'/',
});

type PreviewProfile={id:string;name:string;age:number;district:string;gender:'mujer'|'hombre';connection:'citas'|'amistad'|'video';tagline:string;media:string[]};

// Keep the public landing preview intentionally small. These are illustrative
// cards, not a real user feed; four cards preserve the directory-first layout
// while avoiding a large duplicated RSC payload on the most performance-sensitive page.
// Illustrative cards must never imply real-time presence or completed verification.
const previewProfiles:PreviewProfile[]=[
  {id:'p1',name:'Lucía',age:27,district:'Miraflores',gender:'mujer',connection:'citas',tagline:'Café, viajes y conversaciones sin prisa.',media:['2 fotos','audio']},
  {id:'p2',name:'Mateo',age:31,district:'Barranco',gender:'hombre',connection:'amistad',tagline:'Música, fotografía y planes de fin de semana.',media:['3 fotos']},
  {id:'p3',name:'Valeria',age:29,district:'Surco',gender:'mujer',connection:'video',tagline:'Primero conversar, luego vemos qué surge.',media:['video','2 fotos']},
  {id:'p4',name:'Diego',age:33,district:'San Borja',gender:'hombre',connection:'citas',tagline:'Cocina, running y escapadas fuera de Lima.',media:['2 fotos']},
];

const districtLinks=[
  ['Miraflores','/lima/miraflores'],['Surco','/lima/santiago-de-surco'],['San Borja','/lima/san-borja'],['Barranco','/lima/barranco'],
  ['Lince','/lima/lince'],['La Molina','/lima/la-molina'],['Jesús María','/lima/jesus-maria'],['San Isidro','/lima/san-isidro'],
] as const;

export default function LandingPage(){
  return <main className={styles.page} data-home-page>
    <div className={styles.trustStrip}>🔥 CitaFuego · Solo adultos 18+ · perfiles y contenido sujetos a controles de seguridad y moderación</div>

    <div className={styles.shell}>
      <HomeDirectoryEnhancements/>

      <section className={styles.directorySection} aria-label="Ejemplos ilustrativos de perfiles">
        <div data-preview-grid data-grid-class={styles.profileGrid} data-list-class={styles.profileList} className={styles.profileGrid}>
          {previewProfiles.map((profile,index)=><article
            className={styles.profilePreview}
            key={profile.id}
            data-preview-profile
            data-connection={profile.connection}
            data-gender={profile.gender}
            data-district={profile.district}
            data-verified="false"
            data-online="false"
            data-search={`${profile.name} ${profile.district} ${profile.tagline}`.toLowerCase()}
          >
            <div className={`${styles.previewPhoto} ${styles[`previewTone${(index%4)+1}`]}`}>
              <span className={styles.previewBadge}>Vista previa · ejemplo ilustrativo</span>
              <div className={styles.previewSilhouette} aria-hidden="true"><span>●</span><b>●</b></div>
            </div>
            <div className={styles.previewBody}>
              <div className={styles.previewName}><strong>{profile.name}, {profile.age}</strong></div>
              <p style={{color:'#626b76'}}>{profile.district} · <span data-distance-label>≤ 10 km</span></p>
              <div className={styles.mediaTags}>{profile.media.map(item=><span key={item}>{item}</span>)}</div>
              <p className={styles.tagline}>{profile.tagline}</p>
              <div className={styles.previewActions}><a href="/descubrir">Ver perfiles reales</a><a href="/registro">Crear perfil</a></div>
            </div>
          </article>)}
        </div>
        <div className={styles.noResults} data-preview-empty hidden><strong>No hay ejemplos ilustrativos con esos filtros.</strong><button type="button" data-reset-preview>Restablecer filtros</button></div>
        <div className={styles.directoryCta}><a className={styles.primaryCta} href="/registro">Crear mi perfil gratis</a><GoogleContinueLink/><a className={styles.secondaryCta} href="/iniciar-sesion">Ya tengo cuenta</a></div>
      </section>

      <PublicDirectoryPreview/>

      <section className={styles.explainer} aria-labelledby="citas-lima">
        <p className={styles.eyebrow}>CitaFuego en Lima</p>
        <h2 id="citas-lima">Conoce personas reales con más contexto antes de conversar</h2>
        <p>CitaFuego está diseñado como una plataforma de citas y conexiones entre adultos. La experiencia prioriza intención de relación, distrito aproximado, intereses, señales de verificación y controles de privacidad. No publicamos direcciones exactas ni convertimos los perfiles en anuncios de servicios.</p>
        <div className={styles.explainerGrid}>
          <article><strong>Explora</strong><span>Filtra por zona, intención y señales de confianza.</span></article>
          <article><strong>Conecta</strong><span>Like mutuo antes de abrir una conversación privada.</span></article>
          <article><strong>Controla</strong><span>Bloqueo, denuncia, verificación y privacidad desde la cuenta.</span></article>
        </div>
      </section>

      <section className={styles.linkSection} aria-label="Distritos de Lima">
        <h2>Distritos principales de Lima</h2>
        <div className={styles.linkCloud}>{districtLinks.map(([label,href])=><a href={href} key={href}>{label}</a>)}<a href="/lima">+ Ver todos</a></div>
      </section>

      <section className={styles.linkSection} aria-label="Funciones más usadas">
        <h2>Lo más usado en CitaFuego</h2>
        <div className={styles.linkCloud}>
          <a href="/verificacion">Perfiles verificados</a>
          <a href="/como-funciona">Cómo funciona</a>
          <a href="/seguridad-privacidad">Privacidad</a>
          <a href="/safety">Consejos de seguridad</a>
          <a href="/guias">Guías para citas</a>
          <a href="/peru">Citas en Perú</a>
          <a href="/lima">Citas en Lima</a>
          <a href="/callao">Citas en Callao</a>
          <a href="/boost">Impulso de perfil · US$1.99</a>
          <a href="/invite">Invita y gana 3 días</a>
          <a href="/registro">Crear perfil</a>
        </div>
      </section>
    </div>

    <footer className={styles.footer}>
      <div><strong>🔥 CitaFuego</strong><span>Contenido y comunidad solo para mayores de 18 años.</span></div>
      <nav><a href="/terminos">Términos</a><a href="/privacidad">Privacidad</a><a href="/community-guidelines">Comunidad</a><a href="/safety">Seguridad</a><a href="/reembolsos">Reembolsos</a><a href="/cookies">Cookies</a><a href="/libro-de-reclamaciones">Reclamaciones</a><a href="/contacto">Contacto</a><a href="/help">Ayuda</a></nav>
    </footer>
  </main>;
}
