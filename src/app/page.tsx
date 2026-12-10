import Image from 'next/image';
import Link from 'next/link';
import type {Metadata} from 'next';
import {InterfaceIcon,type InterfaceIconName} from '@/components/interface/icon';
import {HomeDirectoryEnhancements} from '@/components/public/HomeDirectoryEnhancements';
import {SiteText} from '@/components/site-language';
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
  {href:'/tools',icon:'grid',label:{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}},
  {href:'/astro',icon:'orbit',label:{es:'Astrología y tradiciones',en:'Astrology and traditions',pt:'Astrologia e tradições',zh:'星座与民俗'}},
  {href:'/shop',icon:'bag',label:{es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字产品'}},
  {href:'/gifts',icon:'gift',label:{es:'Regalos digitales',en:'Digital gifts',pt:'Presentes digitais',zh:'数字礼物'}},
  {href:'/ai',icon:'star',label:{es:'IA gratis',en:'Free AI',pt:'IA grátis',zh:'免费 AI'}},
  {href:'/github-projects',icon:'numbers',label:{es:'Proyectos GitHub',en:'GitHub projects',pt:'Projetos GitHub',zh:'GitHub 项目'}},
] satisfies {href:string;icon:InterfaceIconName;label:Record<'es'|'en'|'pt'|'zh',string>}[];

export default function LandingPage(){
  return <main className={styles.page} data-home-page data-liquid-home data-compact-home>
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.heroArtwork} src="/images/studio-flames.webp" alt="" fill preload unoptimized/>
      <div className={styles.heroCopy}>
        <h1 id="home-title">Explora. Calcula. Estudia. Crece.</h1>
        <p><SiteText copy={{es:'Astrología, herramientas gratis y productos digitales para tus ideas.',en:'Astrology, free tools and digital products for your ideas.',pt:'Astrologia, ferramentas grátis e produtos digitais para suas ideias.',zh:'探索星座民俗、免费工具与数字产品。'}}/></p>
        <div className={styles.heroActions}>
          <a href="#herramientas-estudio" className={styles.primary}><SiteText copy={{es:'Explorar ahora',en:'Explore now',pt:'Explorar agora',zh:'立即探索'}}/><InterfaceIcon name="right"/></a>
          <Link href="/estudio" className={styles.secondary} prefetch={false}><SiteText copy={{es:'Entrar al estudio',en:'Enter the studio',pt:'Entrar no estúdio',zh:'进入工作室'}}/><InterfaceIcon name="right"/></Link>
        </div>
      </div>
    </section>

    <div className={styles.content} id="recorrido">
      <nav id="herramientas-estudio" className={styles.shortcuts} aria-label="Explorar CitaFuego">
        {sections.map(({href,icon,label})=><Link key={href} href={href} prefetch={false}>
          <i><InterfaceIcon name={icon}/></i><strong><SiteText copy={label}/></strong><InterfaceIcon name="right"/>
        </Link>)}
      </nav>
      <HomeDirectoryEnhancements/>
    </div>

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
