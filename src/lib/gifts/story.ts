import {z} from 'zod';

const text=(max:number)=>z.string().trim().max(max);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===v;},'Fecha inválida');
const image=z.string().max(480000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/);
const audio=z.string().max(1050000).regex(/^data:audio\/(mpeg|mp4|ogg|webm|wav|aac|x-wav|x-m4a);base64,[A-Za-z0-9+/=]+$/);
export const storySchema=z.object({
  version:z.literal(1),sender:text(50).min(1),recipient:text(50).min(1),title:text(100).min(1),since:date,
  cover:image.or(z.literal('')),photos:z.array(z.object({src:image,caption:text(150)})).max(8),
  letter:text(6000),songTitle:text(100),song:audio.or(z.literal('')),voice:audio.or(z.literal('')),
  events:z.array(z.object({date,title:text(100).min(1),description:text(600)})).max(12),
  places:z.array(z.object({name:text(100).min(1),description:text(400),lat:z.number().finite().min(-85).max(85),lon:z.number().finite().min(-180).max(180)})).max(10),
  questions:z.array(z.object({prompt:text(200).min(1),options:z.tuple([text(100).min(1),text(100).min(1)]),correct:z.union([z.literal(0),z.literal(1)])})).max(3),
  voucher:text(240),closing:text(300),
}).strict();
export type Story=z.infer<typeof storySchema>;
export const maxStoryBytes=2_400_000;
export const newStory=():Story=>({version:1,sender:'',recipient:'',title:'Nuestra historia',since:new Date().toISOString().slice(0,10),cover:'',photos:[],letter:'',songTitle:'',song:'',voice:'',events:[],places:[],questions:[],voucher:'',closing:''});
export function daysTogether(since:string,now=new Date()){
 const start=Date.parse(since+'T00:00:00Z');const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 return Number.isFinite(start)?Math.max(0,Math.floor((today-start)/86400000)):0;
}
export const storyEnvelope=z.object({version:z.literal(1),iv:z.string().regex(/^[A-Za-z0-9_-]{16}$/),ciphertext:z.string().min(20).max(3_201_000).regex(/^[A-Za-z0-9_-]+$/)}).strict();
export type StoryEnvelope=z.infer<typeof storyEnvelope>;
const encode=(bytes:Uint8Array)=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const decode=(value:string)=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
export async function encryptStory(value:Story){
 const clean=storySchema.parse(value);const bytes=new TextEncoder().encode(JSON.stringify(clean));if(bytes.length>maxStoryBytes)throw new Error('El regalo supera 2,4 MB. Reduce fotos o audio.');
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
 return {envelope:{version:1 as const,iv:encode(iv),ciphertext:encode(new Uint8Array(encrypted))},key:encode(new Uint8Array(await crypto.subtle.exportKey('raw',key)))};
}
export async function decryptStory(input:unknown,secret:string){
 const envelope=storyEnvelope.parse(input);if(!/^[A-Za-z0-9_-]{43}$/.test(secret))throw new Error('Clave inválida');
 const key=await crypto.subtle.importKey('raw',decode(secret),{name:'AES-GCM'},false,['decrypt']);
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(envelope.iv)},key,decode(envelope.ciphertext));
 return storySchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
}
