'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type IconName='home'|'explore'|'favorites'|'profile';

const items = [
  { href: '/', icon: 'home' as IconName, label: 'Inicio' },
  { href: '/explorar', icon: 'explore' as IconName, label: 'Explorar' },
  { href: '/favoritos', icon: 'favorites' as IconName, label: 'Favoritos' },
  { href: '/perfil', icon: 'profile' as IconName, label: 'Mi perfil' },
] as const;

function TabIcon({name}:{name:IconName}){
  if(name==='home') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 10.5 8-7 8 7v9a1.6 1.6 0 0 1-1.6 1.6h-4.1v-6h-4.6v6H5.6A1.6 1.6 0 0 1 4 19.5v-9Z"/></svg>;
  if(name==='explore') return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1Z"/></svg>;
  if(name==='favorites') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.2S4.5 14.8 4.5 9.6A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.6c0 5.2-7.5 9.6-7.5 9.6Z"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.7-3.4 2.9-5.2 6.5-5.2s5.8 1.8 6.5 5.2"/></svg>;
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="bottomNav iosTabBar" aria-label="Navegación principal">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            className={`navItem${active ? ' active' : ''}`}
            href={item.href}
            aria-current={active ? 'page' : undefined}
          >
            <span className="navIcon"><TabIcon name={item.icon}/></span>
            <span className="navLabel">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
