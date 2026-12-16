import Image from 'next/image';
import Link from 'next/link';
import type {Metadata} from 'next';
import {InterfaceIcon,type InterfaceIconName} from '@/components/interface/icon';
import {SiteText} from '@/components/site-language';
import {publicMetadata} from '@/lib/seo';
import './immersive-fonts.css';
import './liquid-home-chrome.css';
import styles from './home.module.css';

export const metadata:Metadata=publicMetadata({
  title:'Regalos digitales personalizados y productos descargables | CitaFuego',
  description:'Crea sorpresas de cumpleaños, tarjetas, álbumes y regalos para compartir. Descubre productos digitales, astrología y herramientas gratuitas.',
  path:'/',
});

const launchLinks=[
  {href:'/gifts/birthday-surprise',icon:'cake',label:{es:'Sorpresa de cumpleaños',en:'Birthday surprise',pt:'Surpresa de aniversário',zh:'生日惊喜'}},
  {href:'/gifts/amigo-secreto',icon:'gift',label:{es:'Amigo Secreto',en:'Secret Santa',pt:'Amigo secreto',zh:'秘密礼物交换'}},
  {href:'/gifts/tarjetas-navidenas',icon:'mail',label:{es:'Tarjetas de Navidad',en:'Christmas cards',pt:'Cartões de Natal',zh:'圣诞贺卡'}},
  {href:'/gifts/new-year-wishes',icon:'calendar',label:{es:'Deseos de Año Nuevo',en:'New Year wishes',pt:'Desejos de Ano Novo',zh:'新年祝福'}},
  {href:'/shop',icon:'bag',label:{es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字商品'}},
  {href:'/astro/horoscopo-2027',icon:'orbit',label:{es:'Horóscopo 2027',en:'2027 horoscope',pt:'Horóscopo 2027',zh:'2027年星座运势'}},
] as const;

export default function LandingPage(){
  return <main className={styles.page} data-home-page data-liquid-home data-compact-home data-gift-first>
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.heroArtwork} src="/images/fuego/cosmic-cliffs.webp" alt="" fill preload unoptimized/>
      <div className={styles.heroCopy}>
        <h1 id="home-title"><SiteText copy={{es:'Regalos digitales para momentos que importan.',en:'Digital gifts for moments that matter.',pt:'Presentes digitais para momentos especiais.',zh:'为重要时刻制作专属数字礼物。'}}/></h1>
        <p><SiteText copy={{es:'Crea una sorpresa, reúne mensajes de tus amigos o personaliza un recuerdo. Comparte tu regalo con un enlace.',en:'Create a surprise, collect messages or personalize a keepsake. Share your gift with a link.',pt:'Crie uma surpresa, reúna mensagens ou personalize uma lembrança. Compartilhe seu presente por link.',zh:'制作惊喜、收集亲友祝福、定制纪念礼物，通过链接分享。'}}/></p>
        <div className={styles.heroActions}>
          <Link href="/gifts/crear" className={styles.primary}><SiteText copy={{es:'Crear mi regalo gratis',en:'Create my free gift',pt:'Criar meu presente grátis',zh:'免费创建礼物'}}/><InterfaceIcon name="right"/></Link>
          <Link href="/shop" className={styles.secondary}><SiteText copy={{es:'Ver productos digitales',en:'Browse digital products',pt:'Ver produtos digitais',zh:'浏览数字商品'}}/></Link>
        </div>
      </div>
      <a className={styles.imageCredit} href="https://esawebb.org/images/weic2205a/">NASA, ESA, CSA, STScI</a>
    </section>
    <div className={styles.content}>
      <h2><SiteText copy={{es:'Elige un regalo o una ocasión',en:'Choose a gift or occasion',pt:'Escolha um presente ou ocasião',zh:'选择礼物或使用场景'}}/></h2>
      <nav className={styles.shortcuts} aria-label="Regalos y productos">
        {launchLinks.map(({href,icon,label})=><Link key={href} href={href} prefetch={false}>
          <i><InterfaceIcon name={icon as InterfaceIconName}/></i><strong><SiteText copy={label}/></strong><InterfaceIcon name="right"/>
        </Link>)}
      </nav>
      <p><Link href="/gifts"><SiteText copy={{es:'Todos los regalos',en:'All gifts',pt:'Todos os presentes',zh:'全部礼物'}}/></Link> · <Link href="/tools"><SiteText copy={{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}}/></Link></p>
    </div>
    <footer className={`${styles.footer} editorialFooter`}>
      <strong>© CitaFuego</strong>
      <nav aria-label="Información del sitio">
        <Link href="/terminos">Términos</Link><Link href="/privacidad">Privacidad</Link>
        <Link href="/safety">Seguridad</Link><Link href="/reembolsos">Reembolsos</Link><Link href="/cookies">Cookies</Link>
        <Link href="/libro-de-reclamaciones">Reclamaciones</Link><Link href="/contacto">Contacto</Link>
      </nav>
    </footer>
  </main>;
}
