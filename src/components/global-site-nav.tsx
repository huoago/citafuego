import { profilesEnabled } from '@/lib/features/profiles';
/* eslint-disable @next/next/no-html-link-for-pages */
import {GlobalAccountActions} from '@/components/global-account-actions';
import {SiteNavLink} from '@/components/site-language';

export const freeTools={href:'/tools',icon:'grid',label:{es:'Herramientas',en:'Tools',pt:'Ferramentas',zh:'工具'}} as const;

export const directoryLinks: readonly {href:string;icon:'grid';label:{es:string;en:string;pt:string;zh:string}}[] = [];

/* Gift-first public navigation; legacy routes remain available to existing users. */
export const primaryNav = [
  {href:'/gifts',icon:'gift',label:{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}},
  {href:'/shop',icon:'bag',label:{es:'Tienda',en:'Shop',pt:'Loja',zh:'商城'}},
  {href:'/astro',icon:'orbit',label:{es:'Astrología',en:'Astrology',pt:'Astrologia',zh:'星座民俗'}},
  freeTools,
] as const;

export function GlobalSiteNav(){
  return <header className="globalSiteNav" data-global-site-nav data-profiles-enabled={String(profilesEnabled)}>
    <div className="globalSiteNavInner">
      <a href="/" className="globalSiteBrand" aria-label="CitaFuego · volver al inicio" data-home-link>
        <span className="globalSiteBrandMark" aria-hidden="true"><span className="globalSiteBrandMascot"/></span><strong>CitaFuego</strong>
      </a>
      <nav className="globalSitePrimary" aria-label="Navegación principal">
        {primaryNav.map(item=><SiteNavLink key={item.href} href={item.href} copy={item.label} icon={item.icon} includeSubpaths/>)}
      </nav>
      <div className="globalMobileTools"><SiteNavLink href={freeTools.href} copy={freeTools.label} icon={freeTools.icon} includeSubpaths/></div>
      <GlobalAccountActions directoryLinks={directoryLinks}/>
    </div>
  </header>;
}
