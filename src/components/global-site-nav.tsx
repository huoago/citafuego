/* eslint-disable @next/next/no-html-link-for-pages */
import {GlobalAccountActions} from '@/components/global-account-actions';
import {compactHomeCopy} from '@/lib/home-feature-copy';
import {SiteNavLink} from '@/components/site-language';

const freeTools={href:'/tools',icon:'grid',label:{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}} as const;

export const directoryLinks = [
  {href:'/fitness',icon:'compass',label:compactHomeCopy.fitness},
  {href:'/ai',icon:'star',label:{es:'IA gratis',en:'Free AI',pt:'IA grátis',zh:'免费 AI'}},
  {href:'/github-projects',icon:'grid',label:{es:'GitHub',en:'GitHub projects',pt:'GitHub',zh:'GitHub 项目'}},
] as const;

const primary=[
  {href:'/shop',icon:'bag',label:{es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字产品'}},
  {href:'/astro',icon:'orbit',label:{es:'Astrología',en:'Astrology',pt:'Astrologia',zh:'星座民俗'}},
  {href:'/gifts',icon:'gift',label:{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}},
  freeTools,
  ...directoryLinks,
] as const;

export function GlobalSiteNav(){
  return <header className="globalSiteNav" data-global-site-nav>
    <div className="globalSiteNavInner">
      <a href="/" className="globalSiteBrand" aria-label="CitaFuego · volver al inicio" data-home-link>
        <span className="globalSiteBrandMark" aria-hidden="true"><span className="globalSiteBrandMascot"/></span><strong>CitaFuego</strong>
      </a>
      <nav className="globalSitePrimary" aria-label="Navegación principal">
        <a className="globalLiquidLink" href="/explorar">Explorar</a>
        {primary.map(item=><SiteNavLink key={item.href} href={item.href} copy={item.label} icon={item.icon} includeSubpaths/>)}
        <a className="globalLiquidLink" href="/estudio">Estudio</a>
      </nav>
      <div className="globalMobileTools"><SiteNavLink href={freeTools.href} copy={freeTools.label} icon={freeTools.icon} includeSubpaths/></div>
      <GlobalAccountActions directoryLinks={directoryLinks}/>
    </div>
  </header>;
}
