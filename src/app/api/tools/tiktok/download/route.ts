import { mediaUrl, readTicket } from '@/server/tiktok-download';

export const runtime='nodejs';
export const maxDuration=60;

const types:Record<string,string>={
  'video/mp4':'mp4','audio/mpeg':'mp3','audio/mp3':'mp3','audio/mp4':'m4a','audio/aac':'aac',
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif',
};

export async function GET(request:Request) {
  const token=new URL(request.url).searchParams.get('t');
  const ticket=readTicket(token);
  const plain={'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'};
  if(!ticket) return new Response('El enlace caducó. Vuelve a buscar la publicación.',{status:404,headers:plain});
  const maxSize=ticket.kind==='photo'?16*1024*1024:ticket.kind==='audio'?48*1024*1024:192*1024*1024;
  const expected=ticket.kind==='photo'?'image/':ticket.kind==='audio'?'audio/':'video/';

  try {
    let url=ticket.url;
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(55_000)]);
    for(let hop=0;hop<4;hop++){
      const upstream=await fetch(url,{cache:'no-store',redirect:'manual',signal,headers:{accept:expected+'*'}});
      if([301,302,303,307,308].includes(upstream.status)){
        const location=upstream.headers.get('location');
        const next=location?mediaUrl(new URL(location,url).href):null;
        await upstream.body?.cancel();
        if(!next) break;
        url=next;
        continue;
      }
      if(!upstream.ok||!upstream.body) break;
      const contentType=(upstream.headers.get('content-type')??'').split(';')[0].trim().toLowerCase();
      const size=Number(upstream.headers.get('content-length'));
      const extension=types[contentType];
      if(!extension||!contentType.startsWith(expected)||size>maxSize||!Number.isSafeInteger(size)){
        await upstream.body.cancel();
        break;
      }
      let read=0;
      const body=upstream.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({
        transform(chunk,controller){
          read+=chunk.byteLength;
          if(read>maxSize) controller.error(new Error('size_limit'));
          else controller.enqueue(chunk);
        },
      }));
      const variant=ticket.kind==='photo'?'-foto-'+ticket.index:ticket.kind==='hd'?'-hd':ticket.kind==='watermarked'?'-marca':'';
      return new Response(body,{headers:{
        ...plain,'Content-Type':contentType,
        'Content-Disposition':`attachment; filename="tiktok-${ticket.id}${variant}.${extension}"`,
        ...(size>0?{'Content-Length':String(size)}:{}),
      }});
    }
  }catch{}
  return new Response('No pudimos descargar este archivo. Abre la fuente o vuelve a buscar la publicación.',{status:502,headers:plain});
}
