import { parseTikTokLink } from '@/lib/tiktok-download';
import { createTicket, getLimitedText, parseProviderPost, provider } from '@/server/tiktok-download';

export const runtime='nodejs';
export const maxDuration=20;
const headers={'Cache-Control':'no-store'};

function fail(error:string,status:number) {
  return Response.json({error},{status,headers});
}

export async function POST(request:Request) {
  const origin=request.headers.get('origin');
  if(request.headers.get('sec-fetch-site')==='cross-site') return fail('invalid',403);
  if(origin) {
    try {
      const originHost=new URL(origin).host;
      if(originHost!==request.headers.get('host')&&originHost!==new URL(request.url).host) return fail('invalid',403);
    }catch{return fail('invalid',403);}
  }
  if(!request.headers.get('content-type')?.startsWith('application/json')) return fail('invalid',400);
  let payload:unknown;
  try {
    payload=JSON.parse(await getLimitedText(new Response(request.body),4096));
  }catch{return fail('invalid',400);}
  const input=payload&&typeof payload==='object'&&'link' in payload ? payload.link : null;
  const link=typeof input==='string'?parseTikTokLink(input):null;
  if(!link) return fail('invalid',400);
  const target=new URL('/api/',provider);
  target.searchParams.set('url',link.id??link.url);
  target.searchParams.set('hd','1');

  try {
    const response=await fetch(target,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(11_000),headers:{accept:'application/json'}});
    if(response.status===429) return fail('busy',429);
    if(!response.ok) return fail('upstream',502);
    const result=JSON.parse(await getLimitedText(response,192_000)) as {code?:number;msg?:unknown;data?:unknown};
    if(result.code!==0) {
      const message=typeof result.msg==='string'?result.msg:'';
      if(/limit|too many|frequency|frequent/i.test(message)) return fail('busy',429);
      return fail('unavailable',404);
    }
    const post=parseProviderPost(result.data,link.id);
    if(!post) return fail('unavailable',404);
    const {sources,...preview}=post;
    const assets=sources.map(source=>{
      const ticket=createTicket(post.id,source);
      return {kind:source.kind,index:source.index,clean:source.clean,direct:source.url,
        href:ticket ? '/api/tools/tiktok/download?t='+ticket : source.url};
    });
    return Response.json({...preview,assets},{headers});
  }catch{return fail('upstream',502);}
}
