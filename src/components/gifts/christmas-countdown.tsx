'use client';
import {useEffect,useState} from 'react';

// Christmas countdown, server-safe (renders only after mount).
export function ChristmasCountdown(){
  const [now,setNow]=useState<number|null>(null);
  useEffect(()=>{
    const t=setInterval(()=>setNow(Date.now()),1000);
    const kick=setTimeout(()=>setNow(Date.now()),0);
    return()=>{clearInterval(t);clearTimeout(kick);};
  },[]);
  if(now===null)return <span className="giftCountdownPill">…</span>;
  const target=new Date(new Date().getFullYear(),11,25).getTime();
  if(now>target)return <span className="giftCountdownPill">¡Feliz Navidad! 🎄</span>;
  const diff=target-now;
  const d=Math.floor(diff/864e5),h=Math.floor(diff%864e5/36e5),m=Math.floor(diff%36e5/6e4),s=Math.floor(diff%6e4/1e3);
  return <span className="giftCountdownPill" aria-label="Cuenta regresiva para Navidad">🎄 {d}d {h}h {m}m {s}s</span>;
}
