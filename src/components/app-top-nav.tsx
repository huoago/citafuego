'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const items=[
  {href:'/descubrir',label:'Descubrir',icon:'⌁'},
  {href:'/comunidad',label:'Comunidad',icon:'◎'},
  {href:'/azar',label:'Azar',icon:'✦'},
  {href:'/likes',label:'Likes',icon:'♡'},
  {href:'/matches',label:'Matches',icon:'🔥'},
  {href:'/chats',label:'Chat',icon:'◌'},
  {href:'/citas',label:'Citas',icon:'⌖'},
];

export function AppTopNav(){
  const pathname=usePathname();
  const[unreadChats,setUnreadChats]=useState(0);

  useEffect(()=>{
    let active=true;
    async function refreshUnread(){
      const response=await fetch('/api/chat-read',{cache:'no-store'}).catch(()=>null);
      if(!active||!response?.ok)return;
      const data=await response.json().catch(()=>null) as {unreadCount?:number}|null;
      const count=Number(data?.unreadCount);
      if(active&&Number.isFinite(count))setUnreadChats(Math.max(0,count));
    }
    function onUnreadChanged(event:Event){
      const count=Number((event as CustomEvent<number>).detail);
      if(Number.isFinite(count))setUnreadChats(Math.max(0,count));
      else void refreshUnread();
    }
    window.addEventListener('citafuego:chat-unread',onUnreadChanged);
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void refreshUnread()},15000);
    void refreshUnread();
    return()=>{
      active=false;
      window.clearInterval(timer);
      window.removeEventListener('citafuego:chat-unread',onUnreadChanged);
    };
  },[]);

  return <nav className="datingTopNav" aria-label="Funciones principales de CitaFuego">
    <div className="datingTopNavTrack">
      {items.map(item=>{
        const active=pathname===item.href||pathname.startsWith(`${item.href}/`);
        const badge=item.href==='/chats'&&unreadChats>0;
        return <Link key={item.href} href={item.href} className={active?'active':''} aria-current={active?'page':undefined}>
          <span aria-hidden="true">{item.icon}</span><b>{item.label}</b>{badge?<span className="navUnreadBadge" aria-label={`${unreadChats} mensajes sin leer`}>{unreadChats>99?'99+':unreadChats}</span>:null}
        </Link>;
      })}
    </div>
  </nav>;
}
