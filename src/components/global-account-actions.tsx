/* eslint-disable @next/next/no-html-link-for-pages */
import type { directoryLinks as links } from '@/components/global-site-nav';
import { SiteLanguageMenu, SiteNavLink, SiteText } from '@/components/site-language';

const accountStateScript=String.raw`(()=>{
  const init=()=>{
    if(location.pathname.startsWith('/tools/widget/'))return;
    const root=document.querySelector('[data-global-account-actions]');
    if(!root||root.dataset.bound==='true')return;
    root.dataset.bound='true';

    const render=(state)=>{
      const authenticated=state?.authenticated===true;
      root.querySelectorAll('[data-account-guest]').forEach((node)=>{node.hidden=authenticated;});
      root.querySelectorAll('[data-account-auth]').forEach((node)=>{node.hidden=!authenticated;});
      const admin=root.querySelector('[data-account-admin]');
      if(admin)admin.hidden=!(authenticated&&state?.admin===true);
      const summary=root.querySelector('.globalSiteMenu summary');
      if(summary)summary.setAttribute('aria-label',authenticated?'Abrir menú de cuenta':'Abrir menú');
      root.dataset.accountState=authenticated?'authenticated':'guest';
    };

    const refresh=async()=>{
      const response=await fetch('/api/auth/session',{credentials:'same-origin',cache:'no-store',headers:{accept:'application/json'}}).catch(()=>null);
      if(!response?.ok){render(null);return;}
      const data=await response.json().catch(()=>null);
      render(data);
    };

    void refresh();
    window.addEventListener('pageshow',()=>void refresh());
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void refresh();});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();`;

export function GlobalAccountActions({directoryLinks}:{directoryLinks:typeof links}){
  return <nav className="globalSiteActions" aria-label="Acciones de cuenta" data-global-account-actions data-account-state="guest">
    <a href="/guardados" className="globalSiteIconButton" aria-label="Guardados" title="Guardados">♡</a>
    <a data-account-guest href="/registro" className="globalSitePrimaryButton"><SiteText copy={{es:'+ Crear perfil',en:'+ Create profile',pt:'+ Criar perfil',zh:'+ 创建资料'}}/></a>
    <a data-account-guest href="/iniciar-sesion" className="globalSitePrimaryButton globalLiquidLogin"><SiteText copy={{es:'Iniciar sesión',en:'Sign in',pt:'Entrar',zh:'登录'}}/></a>
    <a data-account-auth hidden href="/perfil" className="globalSitePrimaryButton globalAccountPrimary"><SiteText copy={{es:'Mi perfil',en:'My profile',pt:'Meu perfil',zh:'我的资料'}}/></a>
    <details className="globalSiteMenu"><summary aria-label="Abrir menú">☰</summary><div className="globalSiteMenuPanel">
      <p className="globalSiteMenuLabel">Explorar</p>
      <SiteNavLink href="/" icon="home" copy={{es:'Inicio',en:'Home',pt:'Início',zh:'首页'}}/>
      <SiteNavLink href="/tools" icon="grid" copy={{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}}/>
      {directoryLinks.map(item => <SiteNavLink key={item.href} href={item.href} copy={item.label} icon={item.icon} includeSubpaths/>)}
      <p className="globalSiteMenuLabel">Contenido</p>
      <SiteNavLink href="/astro" icon="orbit" copy={{es:'Astrología',en:'Astrology',pt:'Astrologia',zh:'星座民俗'}}/>
      <SiteNavLink href="/shop" icon="bag" copy={{es:'Tienda',en:'Shop',pt:'Loja',zh:'商城'}}/>
      <SiteNavLink href="/gifts" icon="gift" copy={{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}}/>
      <SiteNavLink href="/estudio" icon="write" copy={{es:'Estudio',en:'Studio',pt:'Estúdio',zh:'创作工作室'}}/>
      <p className="globalSiteMenuLabel">Cuenta</p>
      <a data-account-guest href="/iniciar-sesion"><SiteText copy={{es:'Iniciar sesión',en:'Sign in',pt:'Entrar',zh:'登录'}}/></a>
      <a data-account-guest href="/registro"><SiteText copy={{es:'Crear perfil',en:'Create a profile',pt:'Criar perfil',zh:'创建资料'}}/></a>
      <SiteNavLink href="/safety" icon="shield" copy={{es:'Seguridad y Ayuda',en:'Safety and help',pt:'Segurança e ajuda',zh:'安全与帮助'}}/>
      <a data-account-auth hidden href="/perfil"><SiteText copy={{es:'Mi perfil',en:'My profile',pt:'Meu perfil',zh:'我的资料'}}/></a>
      <a data-account-auth hidden href="/descubrir">Descubrir</a>
      <a data-account-auth hidden href="/matches">Matches</a>
      <a data-account-auth hidden href="/chats">Chats</a>
      <a data-account-auth hidden href="/notificaciones">Notificaciones</a>
      <a data-account-auth hidden href="/guardados">Guardados</a>
      <a data-account-admin hidden href="/admin">Administración</a>
      <a data-account-auth hidden href="/logout">Cerrar sesión</a>
    </div></details>
    <SiteLanguageMenu/>
    <script dangerouslySetInnerHTML={{__html:accountStateScript}}/>
  </nav>;
}
