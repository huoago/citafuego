import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { homeDirectoryCopy } from '@/lib/home-feature-copy';
import { SiteText } from '@/components/site-language';
import styles from '@/app/home.module.css';

export function HomeDirectoryEnhancements() {
  return <section className={styles.directory} aria-labelledby="home-directory-title" data-home-directory>
    <h2 id="home-directory-title"><SiteText copy={homeDirectoryCopy.title}/></h2>
    <Link className={styles.directoryLink} href="/explorar" prefetch={false}><SiteText copy={homeDirectoryCopy.explore}/><InterfaceIcon name="right"/></Link>
  </section>;
}
