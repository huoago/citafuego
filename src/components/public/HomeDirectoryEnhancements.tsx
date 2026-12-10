import Link from 'next/link';
import { InterfaceIcon } from '@/components/interface/icon';
import { homeDirectoryCopy } from '@/lib/home-feature-copy';
import { SiteText } from '@/components/site-language';
import styles from '@/app/home.module.css';

export function HomeDirectoryEnhancements() {
  return <section className={styles.directory} aria-labelledby="home-directory-title" data-home-directory>
    <h2 id="home-directory-title"><SiteText copy={{es:'Perfiles personales · 18+',en:'Personal profiles · 18+',pt:'Perfis pessoais · 18+',zh:'个人资料 · 18 岁以上'}}/></h2>
    <Link className={styles.directoryLink} href="/explorar" prefetch={false}><SiteText copy={homeDirectoryCopy.explore}/><InterfaceIcon name="right"/></Link>
  </section>;
}
