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
      <SiteNavLink href="/" icon="home" copy={{es:'Inicio',en:'Home',pt:'Início',zh:'首页'}}/>
      <SiteNavLink href="/tools" icon="grid" copy={{es:'Herramientas gratis',en:'Free tools',pt:'Ferramentas grátis',zh:'免费工具'}}/>
      {directoryLinks.map(item => <SiteNavLink key={item.href} href={item.href} copy={item.label} icon={item.icon} includeSubpaths/>)}
      <SiteNavLink href="/gifts" icon="gift" copy={{es:'Regalos',en:'Gifts',pt:'Presentes',zh:'礼物'}}/>
      <SiteNavLink href="/astro" icon="orbit" copy={{es:'Astrología y cultura oriental',en:'Astrology and East Asian traditions',pt:'Astrologia e cultura oriental',zh:'星座及东方传统文化'}}/>
      <SiteNavLink href="/shop" icon="bag" copy={{es:'Tienda',en:'Shop',pt:'Loja',zh:'商城'}}/>
      <SiteNavLink href="/events" icon="calendar" copy={{es:'Eventos',en:'Events',pt:'Eventos',zh:'活动'}}/>
      <SiteNavLink href="/explorar" icon="compass" copy={{es:'Explorar',en:'Explore',pt:'Explorar',zh:'探索'}}/>
      <SiteNavLink href="/gifts/crear" icon="write" copy={{es:'Crear sorpresa',en:'Create a gift',pt:'Criar surpresa',zh:'制作惊喜'}}/>
      <a className="globalLiquidMenuLink" href="/gifts/canvas"><SiteText copy={{es:'Estudio',en:'Studio',pt:'Estúdio',zh:'创作工作室'}}/></a>
      <SiteNavLink href="/como-funciona" icon="book" copy={{es:'Cómo funciona',en:'How it works',pt:'Como funciona',zh:'使用说明'}}/>
      <SiteNavLink href="/safety" icon="shield" copy={{es:'Seguridad',en:'Safety',pt:'Segurança',zh:'安全'}}/>
      <SiteNavLink href="/help" icon="help" copy={{es:'Ayuda',en:'Help',pt:'Ajuda',zh:'帮助'}}/>
      <SiteNavLink href="/contacto" icon="mail" copy={{es:'Contacto',en:'Contact',pt:'Contato',zh:'联系方式'}}/>
      <a data-account-guest href="/iniciar-sesion"><SiteText copy={{es:'Iniciar sesión',en:'Sign in',pt:'Entrar',zh:'登录'}}/></a>
      <a data-account-guest href="/registro"><SiteText copy={{es:'Crear perfil',en:'Create a profile',pt:'Criar perfil',zh:'创建资料'}}/></a>
      <a data-account-guest href="/guardados"><SiteText copy={{es:'Guardados',en:'Saved',pt:'Salvos',zh:'收藏'}}/></a>
      <a data-account-guest href="/community-guidelines">Normas de la comunidad</a>
      <a data-account-guest href="/seguridad-privacidad">Privacidad</a>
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
