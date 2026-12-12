import Image from 'next/image';
import Link from 'next/link';
import type {Metadata} from 'next';
import {InterfaceIcon,type InterfaceIconName} from '@/components/interface/icon';
import {HomeDirectoryEnhancements} from '@/components/public/HomeDirectoryEnhancements';
import {HomeStudioTour} from '@/components/robot-studio/home-studio-tour';
import { HomeMascots } from '@/components/home/home-mascots';
import { HomeQuickSearch } from '@/components/home/home-quick-search';
import {SiteText} from '@/components/site-language';
import {compactHomeCopy as copy} from '@/lib/home-feature-copy';
import {publicMetadata} from '@/lib/seo';
import './immersive-fonts.css';
import './liquid-home-chrome.css';
import styles from './home.module.css';

export const metadata:Metadata=publicMetadata({
  title:'Productos digitales, astrología y herramientas gratis | CitaFuego',
  description:'Descarga agendas e informes, consulta el horóscopo y el I Ching y convierte imágenes o PDF gratuitamente en tu navegador.',
  path:'/',
});

const sections = [
  {href:'/tools',icon:'grid',label:copy.tools},
  {href:'/astro',icon:'orbit',label:copy.astro},
  {href:'/shop',icon:'bag',label:copy.products},
  {href:'/gifts',icon:'gift',label:copy.gifts},
  {href:'/ai',icon:'star',label:copy.ai},
  {href:'/github-projects',icon:'numbers',label:copy.github},
  {href:'/fitness',icon:'compass',label:copy.fitness},
] satisfies {href:string;icon:InterfaceIconName;label:typeof copy.tools}[];

export default function LandingPage(){
  return <main className={styles.page} data-home-page data-liquid-home data-compact-home>
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.heroArtwork} src="/images/fuego/cosmic-cliffs.webp" alt="" fill preload unoptimized/>
      <div className={styles.heroCopy}>
        <h1 id="home-title">Explora. Calcula. Estudia. Crece.</h1>
        <p><SiteText copy={copy.description}/></p>
        <div className={styles.heroActions}>
          <a href="#herramientas-estudio" className={styles.primary}><SiteText copy={copy.explore}/><InterfaceIcon name="right"/></a>
          <a href="#recorrido" className={styles.secondary}><SiteText copy={copy.studio}/><InterfaceIcon name="right"/></a>
        </div>
      </div>
      <HomeMascots/>
      <a className={styles.imageCredit} href="https://esawebb.org/images/weic2205a/">NASA, ESA, CSA, STScI</a>
    </section>

    <div className={styles.content}>
      <HomeQuickSearch/>
      <nav id="herramientas-estudio" className={styles.shortcuts} aria-label="Explorar CitaFuego">
        {sections.map(({href,icon,label})=><Link key={href} href={href} prefetch={false}>
          <i><InterfaceIcon name={icon}/></i><strong><SiteText copy={label}/></strong><InterfaceIcon name="right"/>
        </Link>)}
      </nav>
      <HomeDirectoryEnhancements/>
    </div>

    <HomeStudioTour/>

    <footer className={`${styles.footer} editorialFooter`}>
      <strong>© CitaFuego</strong>
      <nav aria-label="Información del sitio">
        <Link href="/terminos">Términos</Link><Link href="/privacidad">Privacidad</Link>
        <Link href="/community-guidelines">Comunidad</Link><Link href="/safety">Seguridad</Link>
        <Link href="/reembolsos">Reembolsos</Link><Link href="/cookies">Cookies</Link>
        <Link href="/libro-de-reclamaciones">Reclamaciones</Link>
      </nav>
    </footer>
  </main>;
}
