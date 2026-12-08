import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { SiteText } from '@/components/site-language';
import { astroLinks, browse, free, homePrioritiesCopy as copy } from '@/lib/home-priorities-copy';
import styles from './home-priorities.module.css';

export function HomePriorities() {
  return <div className={styles.home}>
    <section className={styles.hero} aria-labelledby="home-priorities">
      <div className={styles.heroCopy}>
        <h1 id="home-priorities"><SiteText copy={copy.title}/></h1>
        <p><SiteText copy={copy.description}/></p>
        <div className={styles.actions}>
          <Link href="/shop"><SiteText copy={browse}/><InterfaceIcon name="right"/></Link>
          <Link href="/tools"><SiteText copy={free}/></Link>
        </div>
      </div>
    </section>
    <div className={styles.sections}>
      <section aria-labelledby="home-digital">
        <h2 id="home-digital"><SiteText copy={copy.products}/></h2>
        <div className={styles.links}>
          <Link href="/shop/agenda-digital"><InterfaceIcon name="book"/><SiteText copy={copy.planner}/></Link>
          <Link href="/shop/calendario-personalizado"><InterfaceIcon name="calendar"/><SiteText copy={copy.calendar}/></Link>
          <Link href="/shop#astro"><InterfaceIcon name="orbit"/><SiteText copy={copy.reports}/></Link>
        </div>
      </section>
      <section id="astro-destacados" aria-labelledby="home-astro">
        <h2 id="home-astro"><SiteText copy={copy.astrology}/></h2>
        <div className={styles.links}>
          {astroLinks.map(({ href, icon, name }) => <Link key={href} href={href}><InterfaceIcon name={icon}/><SiteText copy={name}/></Link>)}
        </div>
      </section>
    </div>
  </div>;
}
