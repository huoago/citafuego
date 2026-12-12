export type TikTokAssetKind = 'video' | 'hd' | 'watermarked' | 'audio' | 'photo';
export type TikTokAsset = {kind:TikTokAssetKind;index:number;href:string;direct:string;clean?:boolean};
export type TikTokPost = {id:string;title:string;author:string;cover:string|null;duration:number|null;assets:TikTokAsset[]};

const fullHosts = new Set(['www.tiktok.com','tiktok.com','m.tiktok.com']);
const shortHosts = new Set(['vm.tiktok.com','vt.tiktok.com']);

export function parseTikTokLink(input:string) {
  if (input.length>2048) return null;
  const match=input.trim().match(/https?:\/\/[^\s<>"。，、]+/i)?.[0];
  if (!match) return null;
  let url:URL;
  try {url=new URL(match.replace(/[),.!?;]+$/,''));} catch {return null;}
  if (url.username||url.password||url.port||!['https:','http:'].includes(url.protocol)) return null;
  const path=url.pathname.replace(/\/$/,'');
  const short=/^\/[A-Za-z0-9]{3,32}$/;
  if (shortHosts.has(url.hostname)) return short.test(path)?{url:`https://${url.hostname}${path}/`,id:null}:null;
  if (!fullHosts.has(url.hostname)) return null;
  const post=path.match(/^\/@[A-Za-z0-9_.]{1,32}\/(?:video|photo)\/(\d{15,24})$/);
  if (post) return {url:'https://www.tiktok.com'+path,id:post[1]};
  const mobile=path.match(/^\/v\/(\d{15,24})\.html$/);
  if (mobile) return {url:'https://m.tiktok.com'+path,id:mobile[1]};
  if (/^\/t\/[A-Za-z0-9]{3,32}$/.test(path)) return {url:`https://www.tiktok.com${path}/`,id:null};
  return null;
}
