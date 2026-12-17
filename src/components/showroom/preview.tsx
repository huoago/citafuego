'use client';
import {previewText} from '../shop/preview-labels';
import {lazy,Suspense,useState} from 'react';
import {useSiteLanguage} from '@/components/site-language';
import {design} from './models';
import css from './viewer.module.css';

const Viewer=lazy(()=>import('./viewer'));
export function Preview({sku,canBuy=false,price}:{sku:string;canBuy?:boolean;price?:number}){
 const [open,set]=useState(false);
 const lang=useSiteLanguage();
 if(!design(sku)||process.env.NEXT_PUBLIC_SHOP_3D==='off')return null;
 return <><button className={css.trigger} type="button" data-preview={sku} onClick={()=>set(true)}>
 <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.6" aria-hidden><path d="M12 2 22 7v10l-10 5L2 17V7zM2 7l10 5 10-5m-10 5v10"/></svg>
 {previewText[lang]}</button>
 {open&&<Suspense fallback={<span role="status">3D…</span>}><Viewer sku={sku} price={price} canBuy={canBuy} close={()=>set(false)}/></Suspense>}</>;
}
