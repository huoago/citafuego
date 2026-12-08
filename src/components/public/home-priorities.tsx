import Image from 'next/image';
import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { SiteText } from '@/components/site-language';
import { astroLinks, browse, homePrioritiesCopy as copy } from '@/lib/home-priorities-copy';
import styles from './home-priorities.module.css';

const destinations = [
  { href: '/shop', icon: 'bag', title: copy.products, description: copy.productsDescription, tone: 'peach' },
  { href: '/astro', icon: 'orbit', title: copy.astrology, description: copy.astroDescription, tone: 'lilac' },
  { href: '/tools', icon: 'grid', title: copy.tools, description: copy.toolsDescription, tone: 'sage' },
] as const;

export function HomePriorities() {
  return <div className={styles.home}>
    <section className={styles.hero} aria-labelledby="home-priorities">
      <div className={styles.heroCopy}>
        <h1 id="home-priorities"><span><SiteText copy={copy.titleStart}/></span>{' '}<span><SiteText copy={copy.titleEnd}/></span></h1>
        <p><SiteText copy={copy.description}/></p>
        <div className={styles.actions}>
          <Link href="/shop"><SiteText copy={browse}/><InterfaceIcon name="right"/></Link>
          <Link href="/astro/horoscopo-hoy"><InterfaceIcon name="sun"/><SiteText copy={copy.headlineLink}/></Link>
        </div>
      </div>
      <div className={styles.heroArt}>
        <Image src="/showcase/editorial-astro.webp" alt="" fill preload unoptimized sizes="(max-width: 700px) 100vw, (max-width: 1430px) 52vw, 700px"/>
      </div>
    </section>

    <div className={styles.destinations} data-home-destinations>
      {destinations.map(({ href, icon, title, description, tone }) =>
        <Link key={href} href={href} className={styles.destination} data-tone={tone}>
          <span className={styles.destinationIcon}><InterfaceIcon name={icon}/></span>
          <div><strong><SiteText copy={title}/></strong><p><SiteText copy={description}/></p></div>
          <InterfaceIcon name="right"/>
        </Link>)}
    </div>

    <div className={styles.collections}>
      <section aria-labelledby="home-digital" data-home-products>
        <h2 id="home-digital"><SiteText copy={copy.featured}/></h2>
        <Link href="/shop/agenda-digital" className={styles.productFeature}>
          <div className={styles.productArt}><Image src="/showcase/shop.webp" alt="" fill unoptimized sizes="(max-width: 835px) 100vw, 530px"/></div>
          <div className={styles.productCopy}>
            <span><strong><SiteText copy={copy.planner}/></strong><small><SiteText copy={copy.plannerDescription}/></small></span>
            <InterfaceIcon name="right"/>
          </div>
        </Link>
        <div className={styles.productLinks}>
          <Link href="/shop/calendario-personalizado"><InterfaceIcon name="calendar"/><SiteText copy={copy.calendar}/><InterfaceIcon name="right"/></Link>
          <Link href="/shop#astro"><InterfaceIcon name="file"/><SiteText copy={copy.reports}/><InterfaceIcon name="right"/></Link>
        </div>
      </section>
      <section id="astro-destacados" aria-labelledby="home-astro">
        <div className={styles.sectionHeader}>
          <h2 id="home-astro"><SiteText copy={copy.astrology}/></h2>
          <Link href="/astro"><SiteText copy={copy.allAstro}/><InterfaceIcon name="right"/></Link>
        </div>
        <div className={styles.astroGrid}>
          {astroLinks.map(({ href, icon, name }) => <Link key={href} href={href}>
            <span><InterfaceIcon name={icon}/></span><strong><SiteText copy={name}/></strong><InterfaceIcon name="right"/>
          </Link>)}
        </div>
      </section>
    </div>
  </div>;
}
