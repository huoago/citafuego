/* eslint-disable @next/next/no-html-link-for-pages */
import {GlobalAccountActions} from '@/components/global-account-actions';
import {SiteNavLink} from '@/components/site-language';

const primary=[
  {href:'/',icon:'home',label:{es:'Inicio',en:'Home',pt:'Início',zh:'首页'}},
  {href:'/tools',icon:'grid',label:{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}},
  {href:'/shop',icon:'bag',label:{es:'Productos digitales',en:'Digital products',pt:'Produtos digitais',zh:'数字产品'}},
  {href:'/astro',icon:'orbit',label:{es:'Astrología',en:'Astrology',pt:'Astrologia',zh:'星座民俗'}},
  {href:'/gifts',icon:'gift',label:{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}},
  {href:'/explorar',icon:'compass',label:{es:'Explorar',en:'Explore',pt:'Explorar',zh:'探索'}},
  {href:'/events',icon:'calendar',label:{es:'Eventos',en:'Events',pt:'Eventos',zh:'活动'}},
  {href:'/gifts/crear',icon:'write',label:{es:'Crear sorpresa',en:'Create a gift',pt:'Criar surpresa',zh:'制作惊喜'}},
  {href:'/como-funciona',icon:'book',label:{es:'Cómo funciona',en:'How it works',pt:'Como funciona',zh:'使用说明'}},
  {href:'/safety',icon:'shield',label:{es:'Seguridad',en:'Safety',pt:'Segurança',zh:'安全'}},
  {href:'/help',icon:'help',label:{es:'Ayuda',en:'Help',pt:'Ajuda',zh:'帮助'}},
] as const;

export function GlobalSiteNav(){
  return <header className="globalSiteNav" data-global-site-nav>
    <div className="globalSiteNavInner">
      <a href="/" className="globalSiteBrand" aria-label="CitaFuego · volver al inicio" data-home-link>
        <span className="globalSiteBrandMark" aria-hidden="true"><span className="globalSiteBrandMascot"/></span><strong>CitaFuego</strong>
      </a>
      <nav className="globalSitePrimary" aria-label="Navegación principal">
        {primary.map(item=><SiteNavLink key={item.href} href={item.href} copy={item.label} icon={item.icon} optional={['/como-funciona','/safety','/help'].includes(item.href)} compact={['/events','/gifts/crear'].includes(item.href)}/>)}
      </nav>
      <div className="globalMobileTools"><SiteNavLink href={primary[1].href} copy={primary[1].label} icon={primary[1].icon}/></div>
      <GlobalAccountActions/>
    </div>
  </header>;
}
