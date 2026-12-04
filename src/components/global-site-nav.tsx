/* eslint-disable @next/next/no-html-link-for-pages */
import {GlobalAccountActions} from '@/components/global-account-actions';
import {SiteNavLink} from '@/components/site-language';

const primary=[
  {href:'/',label:{es:'Inicio',en:'Home',pt:'Início',zh:'首页'}},
  {href:'/explorar',label:{es:'Explorar',en:'Explore',pt:'Explorar',zh:'探索'}},
  {href:'/gifts',label:{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}},
  {href:'/shop',label:{es:'Tienda',en:'Shop',pt:'Loja',zh:'商城'}},
  {href:'/astro',label:{es:'Astro',en:'Astro',pt:'Astro',zh:'星座文化'}},
  {href:'/events',label:{es:'Eventos',en:'Events',pt:'Eventos',zh:'活动'}},
  {href:'/gifts/crear',label:{es:'Crear sorpresa',en:'Create a gift',pt:'Criar surpresa',zh:'制作惊喜'}},
  {href:'/como-funciona',label:{es:'Cómo funciona',en:'How it works',pt:'Como funciona',zh:'使用说明'}},
  {href:'/safety',label:{es:'Seguridad',en:'Safety',pt:'Segurança',zh:'安全'}},
  {href:'/help',label:{es:'Ayuda',en:'Help',pt:'Ajuda',zh:'帮助'}},
];

export function GlobalSiteNav(){
  return <header className="globalSiteNav" data-global-site-nav>
    <div className="globalSiteNavInner">
      <a href="/" className="globalSiteBrand" aria-label="CitaFuego · volver al inicio" data-home-link>
        <span className="globalSiteBrandMark" aria-hidden="true"><span className="globalSiteBrandMascot"/></span><strong>CitaFuego</strong>
      </a>
      <nav className="globalSitePrimary" aria-label="Navegación principal">
        {primary.map(item=><SiteNavLink key={item.href} href={item.href} copy={item.label}/>)}
      </nav>
      <GlobalAccountActions/>
    </div>
  </header>;
}
