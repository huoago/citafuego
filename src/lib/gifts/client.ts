// CitaFuego Gifts — browser-side RPC wrapper (anon access; all privacy rules
// enforced server-side by the gift_* RPCs).
'use client';
import { createClient } from '@/lib/supabase/client';

export const giftLanguages = { es: 'Español', en: 'English', pt: 'Português', zh: '中文' } as const;

export type GiftTemplate={id:string;kind:string;label:Record<string,string>;description:Record<string,string>;defaultSlots:number;minSlots:number;maxSlots:number;unlockRule:'daily'|'instant'|'custom';isPremium:boolean;themeCss:string};
export type GiftSlotPublic={position:number;locked:boolean;unlockAt:string;filled:boolean;anonymous:boolean|null};
export type GiftPublic={found:boolean;projectId?:string;shareSlug?:string;templateId?:string;creatorNickname?:string;language?:string;timezone?:string;slotCount?:number;startDate?:string;endDate?:string;slots?:GiftSlotPublic[];filledCount?:number;unlockedCount?:number};
export type GiftMessage={position:number;nickname:string|null;body:string;sticker:string|null;unlockedAt:string;createdAt:string};

async function rpc<T=unknown>(fn:string,params:Record<string,unknown>):Promise<T>{
  const supabase=createClient();
  const {data,error}=await supabase.rpc(fn,params as never);
  if(error)throw new Error(String((error as {message?:string})?.message??'rpc_error'));
  return data as T;
}
export const giftsApi={
  listTemplates:()=>rpc<{templates:GiftTemplate[]}>('gift_list_templates',{}),
  createProject:(args:{p_template:string;p_nickname:string;p_language?:string;p_timezone?:string;p_slot_count?:number;p_start_date?:string;p_end_date?:string;p_settings?:Record<string,unknown>;p_session?:string})=>
    rpc<{ok:boolean;projectId:string;shareSlug:string;shareUrl:string;creatorToken:string;slotCount:number;startDate:string;endDate:string;reward?:{ok:boolean;grants?:number;reward?:string};slots:{position:number;unlockAt:string}[]}>('gift_create_project',args),
  getPublic:(slug:string)=>rpc<GiftPublic>('gift_get_public',{p_slug:slug}),
  paidEditions:(project:string, token:string)=>rpc<{sku:string;id:string}[]>('gift_get_paid_editions',{p_project:project,p_token:token}),
  getPaidTheme:(slug:string)=>rpc<string|null>('gift_get_paid_theme',{p_slug:slug}),
  setFreeTheme:(project:string, token:string, theme:string)=>rpc<boolean>('gift_set_free_theme',{p_project:project,p_token:token,p_theme:theme}),
  setPaidTheme:(project:string, token:string, theme:string)=>rpc<boolean>('gift_set_paid_theme',{p_project:project,p_token:token,p_theme:theme}),
  viewUnlocked:(slug:string)=>rpc<{found:boolean;messages?:GiftMessage[]}>('gift_view_unlocked',{p_slug:slug}),
  submitMessage:(args:{p_slug:string;p_position:number;p_nickname:string;p_body:string;p_anonymous?:boolean;p_sticker?:string;p_session?:string;p_language?:string})=>
    rpc<{ok:boolean;position:number}>('gift_submit_message',args),
  adminOpen:(slug:string,token:string)=>rpc<{found:boolean;project?:Record<string,unknown>;slots?:Record<string,unknown>[];shareStats?:{shares:number;clicks:number}}>('gift_admin_open',{p_slug:slug,p_token:token}),
  adminAction:(slug:string,token:string,action:'archive'|'delete_message',position?:number)=>rpc('gift_admin_action',{p_slug:slug,p_token:token,p_action:action,p_position:position}),
  trackShare:(slug:string,channel:string)=>rpc<{ok:boolean;shareId:string}>('gift_track_share',{p_slug:slug,p_channel:channel}),
  trackClick:(slug:string,shareId?:string)=>rpc<{ok:boolean}>('gift_track_click',{p_slug:slug,p_share_id:shareId}),
  report:(slug:string,reason:string,position?:number)=>rpc('gift_report',{p_slug:slug,p_reason:reason,p_position:position}),
  getRewards:(slug:string)=>rpc<{found:boolean;rewards?:{kind:string;createdAt:string}[]}>('gift_get_rewards',{p_slug:slug}),
  listHolidays:(country?:string)=>rpc<{holidays:Record<string,unknown>[]}>('gift_list_holidays',{p_country:country??null}),
  adminStats:()=>rpc<Record<string,unknown>>('gift_admin_stats',{}),
};

export function sessionId():string{
  try{
    let s=window.localStorage.getItem('cf-gift-session');
    if(!s){s=(crypto.randomUUID?.()??Math.random().toString(36).slice(2));window.localStorage.setItem('cf-gift-session',s);}
    return s;
  }catch{return 'anon';}
}
export function getCreatorToken(slug:string):string|null{
  try{return window.localStorage.getItem(`cf-gift-token-${slug}`);}catch{return null;}
}
export function setCreatorToken(slug:string,token:string){
  try{window.localStorage.setItem(`cf-gift-token-${slug}`,token);}catch{/* ignore */}
}
