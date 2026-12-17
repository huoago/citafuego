import {Preview} from '@/components/showroom/preview';
import * as home from '@/lib/gift-home';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import { PRODUCT_I18N } from '@/lib/shop/i18n';
import { astrologyEntertainment } from '@/lib/astro/disclosures';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { profilesEnabled } from '@/lib/features/profiles';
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

export default function LandingPage(){
  return <main className={styles.page} data-home-page data-compact-home data-gift-first>
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.heroArtwork} src="/images/correspondencia.svg" alt="" width={620} height={500} preload unoptimized/>
      <div className={styles.heroCopy}>
        <h1 id="home-title"><SiteText copy={home.title}/></h1>
        <p><SiteText copy={home.description}/></p>
        <div className={styles.heroActions}>
          <Link href="/gifts/crear" className={styles.primary}><SiteText copy={home.create}/><InterfaceIcon name="right"/></Link>
          <Link href="/shop" className={styles.secondary}><SiteText copy={home.browse}/></Link>
        </div>
      </div>
    </section>
    <div className={styles.content}>
      <h2><SiteText copy={home.selected}/></h2>
      <div className={styles.featured} data-featured-products>
        {SHOP_PRODUCTS.filter(p=>isLaunchSku(p.sku) && ['LOVE_LETTER_PREMIUM','EVENT_BIRTHDAY_INVITATION','DESIGN_DIGITAL_PLANNER'].includes(p.sku)).map(p=>
          <div key={p.sku}><Link href={'/shop/'+p.slug}>
            <InterfaceIcon name={p.category==='amor'?'heart':p.category==='eventos'?'cake':'calendar'}/>
            <small>{p.formats}</small>
            <strong><SiteText copy={{es:p.name,en:p.en,...PRODUCT_I18N[p.sku]}}/></strong>
          </Link><Preview sku={p.sku}/></div>)}
      </div>
      <h2><SiteText copy={home.occasion}/></h2>
      <nav className={styles.shortcuts} aria-label="Regalos y productos">
        {home.launchLinks.map(({href,icon,label})=><Link key={href} href={href} prefetch={false}>
          <i><InterfaceIcon name={icon as InterfaceIconName}/></i><strong><SiteText copy={label}/></strong><InterfaceIcon name="right"/>
        </Link>)}
      </nav>
      <p><Link href="/gifts"><SiteText copy={home.gifts}/></Link> · <Link href="/tools"><SiteText copy={home.tools}/></Link></p>
      <p><Link href="/astro"><SiteText copy={home.astro}/></Link> · <SiteText copy={astrologyEntertainment}/></p>
      <p><SiteText copy={home.instructions}/></p>
      {profilesEnabled && <div data-home-directory><Link href="/explorar">Explorar perfiles</Link></div>}
    </div>
    <footer className={`${styles.footer} editorialFooter`}>
      <strong>© CitaFuego</strong>
      <nav aria-label="Información del sitio">
        {home.legal.map(([path,label])=><Link key={path} href={path}><SiteText copy={label}/></Link>)}
      </nav>
    </footer>
  </main>;
}
