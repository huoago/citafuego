'use client';
import { createClient } from '@/lib/supabase/client';

export type SantaEvent = { found:boolean; name?:string; organizerNickname?:string; description?:string; timezone?:string; drawDate?:string; exchangeDate?:string; location?:string; budgetMin?:number; budgetMax?:number; budgetCurrency?:string; status?:string; drawMode?:string; participantCount?:number };
export type SantaResult = { found:boolean; status?:string; drawn?:boolean; receiverName?:string; budgetMin?:number; budgetMax?:number; budgetCurrency?:string; exchangeDate?:string; description?:string; receiverWishlist?:Record<string,unknown>|null };
export type SantaAdmin = { name?:string; status?:string; drawMode?:string; participants?:{name:string;status:string;checkin:string|null}[]; drawnCount?:number };

async function rpc<T=unknown>(fn:string,params:Record<string,unknown>):Promise<T>{
  const supabase=createClient();
  const {data,error}=await supabase.rpc(fn,params as never);
  if(error)throw new Error(String((error as {message?:string})?.message??'rpc_error'));
  return data as T;
}
export const santaApi={
  createEvent:(args:{p_name:string;p_organizer_nickname:string;p_description?:string;p_timezone?:string;p_draw_date?:string;p_exchange_date?:string;p_location?:string;p_budget_min?:number;p_budget_max?:number;p_budget_currency?:string;p_registration_deadline?:string;p_allow_late_join?:boolean;p_wishlist_enabled?:boolean;p_allow_exclusions?:boolean;p_no_reciprocal?:boolean;p_shipping_mode?:boolean;p_draw_mode?:string})=>
    rpc<{ok:boolean;shareSlug:string;adminToken:string;shareUrl:string}>('santa_create_event',args),
  addParticipants:(slug:string,names:string[])=>rpc<{ok:boolean;participants:{name:string;accessToken:string}[]}>('santa_add_participants',{p_slug:slug,p_names:names}),
  getPublic:(slug:string)=>rpc<SantaEvent>('santa_get_public',{p_slug:slug}),
  setExclusions:(slug:string,adminToken:string,exclusions:{from:string;to:string}[])=>rpc('santa_set_exclusions',{p_slug:slug,p_admin_token:adminToken,p_exclusions:exclusions}),
  draw:(slug:string,adminToken:string)=>rpc<{ok:boolean;alreadyDrawn:boolean;participants:number}>('santa_draw',{p_slug:slug,p_admin_token:adminToken}),
  myResult:(slug:string,participantToken:string)=>rpc<SantaResult>('santa_my_result',{p_slug:slug,p_participant_token:participantToken}),
  wishlistUpsert:(slug:string,participantToken:string,fields:{p_likes?:string;p_dislikes?:string;p_interests?:string;p_favorite_colors?:string;p_product_links?:unknown;p_sizes?:string;p_notes?:string})=>
    rpc('santa_wishlist_upsert',{p_slug:slug,p_participant_token:participantToken,...fields}),
  checkin:(slug:string,participantToken:string,state:string)=>rpc('santa_checkin',{p_slug:slug,p_participant_token:participantToken,p_state:state}),
  adminView:(slug:string,adminToken:string)=>rpc<SantaAdmin>('santa_admin_view',{p_slug:slug,p_admin_token:adminToken}),
};

export function santaLocal(){
  try{
    return {
      getAdminToken:(slug:string)=>window.localStorage.getItem(`cf-santa-admin-${slug}`),
      setAdminToken:(slug:string,t:string)=>window.localStorage.setItem(`cf-santa-admin-${slug}`,t),
      getParticipantToken:(slug:string)=>window.localStorage.getItem(`cf-santa-part-${slug}`),
      setParticipantToken:(slug:string,t:string)=>window.localStorage.setItem(`cf-santa-part-${slug}`,t),
    };
  }catch{return {getAdminToken:()=>null,setAdminToken:()=>{},getParticipantToken:()=>null,setParticipantToken:()=>{}};}
}
