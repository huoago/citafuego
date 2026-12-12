import { createHmac, timingSafeEqual } from 'node:crypto';
import type { TikTokAssetKind } from '@/lib/tiktok-download';

export const provider = 'https://tikwm.com';
const cdnDomains = ['tiktokcdn.com','tiktokcdn-us.com','tiktokv.com','tiktokcdn-eu.com'];
const mediaKinds = new Set(['video','hd','watermarked','audio','photo']);

type Source = {kind:TikTokAssetKind;url:string;index:number;clean?:boolean};
type Ticket = Source & {id:string;expires:number};

function signingKey() {
  const secret=process.env.TIKTOK_DOWNLOAD_SIGNING_KEY?.trim()||
    process.env.SUPABASE_SECRET_KEY?.trim()||process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return secret ? createHmac('sha256',secret).update('citafuego/tiktok/download/v1').digest() : null;
}

export function mediaUrl(input:unknown) {
  if (typeof input!=='string'||!input||input.length>2800||!input.startsWith('/')&&!input.startsWith('https://')) return null;
  try {
    const url=new URL(input,provider);
    if(url.protocol!=='https:'||url.username||url.password||url.port) return null;
    if ((url.hostname==='tikwm.com'||url.hostname==='www.tikwm.com')&&
        /^\/video\/media\/(?:play|hdplay|wmplay|music)\//.test(url.pathname)) return url.href;
    if(cdnDomains.some(domain=>url.hostname===domain||url.hostname.endsWith('.'+domain))) return url.href;
  } catch {}
  return null;
}

export function createTicket(id:string,source:Source) {
  const key=signingKey();
  if(!key) return null;
  const payload=Buffer.from(JSON.stringify({...source,id,expires:Date.now()+15*60_000})).toString('base64url');
  const signature=createHmac('sha256',key).update(payload).digest('base64url');
  return payload+'.'+signature;
}

export function readTicket(token:string|null):Ticket|null {
  const key=signingKey();
  if(!key||!token||token.length>4600||!/^[-\w]+\.[-\w]{43}$/.test(token)) return null;
  const [payload,signature]=token.split('.');
  const expected=createHmac('sha256',key).update(payload).digest();
  const received=Buffer.from(signature,'base64url');
  if(expected.length!==received.length||!timingSafeEqual(expected,received)) return null;
  try {
    const data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8')) as Ticket;
    if(!mediaUrl(data.url)||!/^[0-9]{15,24}$/.test(data.id)||!mediaKinds.has(data.kind)||
      !Number.isInteger(data.index)||data.index<0||data.index>40||
      !Number.isFinite(data.expires)||data.expires<Date.now()) return null;
    return data;
  }catch{return null;}
}

export function parseProviderPost(raw:unknown, expectedId:string|null) {
  if (!raw||typeof raw!=='object') return null;
  const data=raw as Record<string,unknown>;
  if (typeof data.id!=='string'||!/^[0-9]{15,24}$/.test(data.id)||
      expectedId&&data.id!==expectedId||data.private===true||data.is_private===true) return null;
  const author=data.author&&typeof data.author==='object'?data.author as Record<string,unknown>:null;
  const images=Array.isArray(data.images)?data.images.map(mediaUrl).filter((url):url is string=>url!==null).slice(0,35):[];
  const play=mediaUrl(data.play), hd=mediaUrl(data.hdplay), watermark=mediaUrl(data.wmplay);
  const audio=mediaUrl(data.music);
  const sources:Source[]=[];
  const seen=new Set<string>();
  const add=(kind:TikTokAssetKind,url:string|null,index=0,clean?:boolean)=>{
    if (!url||seen.has(url)) return;
    seen.add(url);
    sources.push({kind,url,index,clean});
  };
  const marks=(url:string|null)=>Boolean(url && (!watermark||new URL(url).pathname!==new URL(watermark).pathname));
  if(images.length) images.forEach((url,index)=>add('photo',url,index+1));
  else {
    add('hd',hd,0,marks(hd));
    if(play===watermark) add('watermarked',watermark);
    else {
      add('video',play,0,marks(play));
      add('watermarked',watermark);
    }
  }
  add('audio',audio);
  if(!sources.length) return null;
  return {
    id:data.id,title:typeof data.title==='string'?data.title.trim().slice(0,240):'',
    author:typeof author?.nickname==='string'?author.nickname.slice(0,64):
      typeof author?.unique_id==='string'?author.unique_id.slice(0,48):'',
    duration:typeof data.duration==='number'&&data.duration>0&&data.duration<3600?data.duration:null,
    cover:mediaUrl(data.cover)??images[0]??null,sources,
  };
}

export async function getLimitedText(response:Response,limit:number) {
  const reader=response.body?.getReader();
  if(!reader) return '';
  const decoder=new TextDecoder();
  let size=0,result='';
  try {
    while(true) {
      const part=await reader.read();
      if(part.done) return result+decoder.decode();
      size+=part.value.byteLength;
      if(size>limit) {
        await reader.cancel();
        throw new Error('body_limit');
      }
      result+=decoder.decode(part.value,{stream:true});
    }
  }finally{reader.releaseLock();}
}
