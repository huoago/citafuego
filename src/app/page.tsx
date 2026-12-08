import { GiftAdSlot } from '@/components/gifts/gift-ad-slot';
/* eslint-disable @next/next/no-html-link-for-pages */
import {HomeDirectoryEnhancements} from '@/components/public/HomeDirectoryEnhancements';
import {GoogleContinueLink} from '@/components/auth/google-continue-link';
import {PublicDirectoryPreview} from '@/components/showcase/public-directory-preview';
import {HomeFeatureCarousel} from '@/components/home-feature-carousel';
import {GiftsToolMatrix} from '@/components/gifts/gifts-tool-matrix';
import {InterfaceTile} from '@/components/interface/tile';
import {SiteText} from '@/components/site-language';
import {featuredAstro, featuredAstroTitle, featuredAstroReports} from '@/lib/home-feature-copy';
import {CreativeLinks} from '@/components/gifts/creative-links';
import {publicMetadata} from '@/lib/seo';
import type {Metadata} from 'next';
import styles from './home.module.css';

export const metadata:Metadata=publicMetadata({
  title:'Astrología, tradición china y productos digitales | CitaFuego',
  description:'Consulta cartas natales, horóscopos, el I Ching y atlas culturales de quiromancia y fisonomía. Explora informes PDF y regalos digitales.',
  path:'/',
});

const districtLinks=[
  ['Miraflores','/lima/miraflores'],['Surco','/lima/santiago-de-surco'],['San Borja','/lima/san-borja'],['Barranco','/lima/barranco'],
  ['Lince','/lima/lince'],['La Molina','/lima/la-molina'],['Jesús María','/lima/jesus-maria'],['San Isidro','/lima/san-isidro'],
] as const;

export default function LandingPage(){
  return <main className={`${styles.page} publicShowcase`} data-home-page>
    <div className={styles.trustStrip}>🔥 CitaFuego · Solo adultos 18+ · perfiles y contenido sujetos a controles de seguridad y moderación</div>

    <HomeFeatureCarousel/>
    <GiftAdSlot slotKey="home" showVacancy={false}/>
    <div className={`${styles.shell} homeShowcaseContent`}>
      <section className="interfaceCategory" id="astro-destacados" aria-labelledby="astro-destacados-title">
        <h2 id="astro-destacados-title"><SiteText copy={featuredAstroTitle}/></h2>
        <div className="interfaceTiles">
          {featuredAstro.map(tool => <InterfaceTile key={tool.path} href={tool.path} icon={tool.icon} name={<SiteText copy={tool.title}/>}/>)}
          <InterfaceTile href="/shop#astro" icon="bag" name={<SiteText copy={featuredAstroReports}/>}/>
        </div>
      </section>
      <GiftsToolMatrix/>
      <CreativeLinks/>
      <HomeDirectoryEnhancements/>

      <PublicDirectoryPreview/>
      <div className={styles.directoryCta}><a className={styles.primaryCta} href="/registro">Crear mi perfil gratis</a><GoogleContinueLink/><a className={styles.secondaryCta} href="/iniciar-sesion">Ya tengo cuenta</a></div>

      <section className={styles.explainer} aria-labelledby="citas-lima">
        <p className={styles.eyebrow}>CitaFuego en Perú</p>
        <h2 id="citas-lima">Tu página personal, visible cuando tú lo decides</h2>
        <p>CitaFuego es una plataforma de perfiles personales para mayores de 18 años: fotos, intereses y estilo de vida. Tú eliges qué se muestra, quién puede verlo y si los buscadores pueden indexarlo. No publicamos direcciones exactas, contactos transaccionales ni anuncios de servicios.</p>
        <div className={styles.explainerGrid}>
          <article><strong>Explora</strong><span>Filtra por ciudad, distrito, intereses y verificación.</span></article>
          <article><strong>Publica</strong><span>Tu página personal aparece tras la revisión de contenido.</span></article>
          <article><strong>Controla</strong><span>Bloqueo, denuncia, verificación y privacidad desde tu cuenta.</span></article>
        </div>
      </section>

      <section className={styles.linkSection} aria-label="Distritos de Lima">
        <h2>Distritos principales de Lima</h2>
        <div className={styles.linkCloud}>{districtLinks.map(([label,href])=><a href={href} key={href}>{label}</a>)}<a href="/lima">+ Ver todos</a></div>
      </section>

      <section className={styles.linkSection} aria-label="Funciones más usadas">
        <h2>Lo más usado en CitaFuego</h2>
        <div className={styles.linkCloud}>
          <a href="/explorar">Explorar perfiles</a>
          <a href="/perfiles-destacados">Perfiles destacados</a>
          <a href="/ciudades">Ciudades de Perú</a>
          <a href="/verificacion">Perfiles verificados</a>
          <a href="/ayuda">Ayuda y guías</a>
          <a href="/safety">Consejos de seguridad</a>
          <a href="/lima">Perfiles en Lima</a>
          <a href="/arequipa">Perfiles en Arequipa</a>
          <a href="/cusco">Perfiles en Cusco</a>
          <a href="/trujillo">Perfiles en Trujillo</a>
          <a href="/boost">Impulso de perfil · S/6.99</a>
          <a href="/invite">Invita y gana 3 días</a>
          <a href="/registro">Crear mi perfil gratis</a>
        </div>
      </section>
    </div>

    <footer className={styles.footer}>
      <div><strong>🔥 CitaFuego</strong><span>Contenido y comunidad solo para mayores de 18 años.</span></div>
      <nav><a href="/terminos">Términos</a><a href="/privacidad">Privacidad</a><a href="/community-guidelines">Comunidad</a><a href="/safety">Seguridad</a><a href="/reembolsos">Reembolsos</a><a href="/cookies">Cookies</a><a href="/libro-de-reclamaciones">Reclamaciones</a><a href="/contacto">Contacto</a><a href="/help">Ayuda</a></nav>
    </footer>
  </main>;
}
