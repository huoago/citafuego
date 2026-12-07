import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { homeDirectoryCopy } from '@/lib/home-feature-copy';
import { SiteText } from '@/components/site-language';
import styles from '@/app/home.module.css';

export function HomeDirectoryEnhancements() {
  return <section className={styles.directoryHeader} aria-labelledby="home-directory-title" data-home-directory>
    <div>
      <p className={styles.eyebrow}><SiteText copy={homeDirectoryCopy.eyebrow}/></p>
      <h1 id="home-directory-title"><SiteText copy={homeDirectoryCopy.title}/></h1>
      <p><SiteText copy={homeDirectoryCopy.description}/></p>
    </div>
    <Link className={styles.secondaryCta} href="/explorar"><InterfaceIcon name="compass"/> <SiteText copy={homeDirectoryCopy.explore}/></Link>
  </section>;
}
