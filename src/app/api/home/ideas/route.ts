import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';

const headers={'Cache-Control':'no-store'};
const json=(body:object,status=200)=>Response.json(body,{status,headers});

export async function GET() {
  if(!getSupabaseServerSecret()) return json({status:'unavailable'},503);
  const {data,error}=await createServiceClient().rpc('home_ideas_public');
  return error ? json({status:'unavailable'},503) : json({messages:data});
}

export async function POST(request:Request) {
  const origin=request.headers.get('origin');
  if(request.headers.get('sec-fetch-site')==='cross-site') return json({status:'invalid'},403);
  if(origin) {
    try{
      const host=new URL(origin).host;
      if(host!==request.headers.get('host')&&host!==new URL(request.url).host) return json({status:'invalid'},403);
    }catch{return json({status:'invalid'},403);}
  }
  if(!request.headers.get('content-type')?.startsWith('application/json')||
    Number(request.headers.get('content-length'))>4096) return json({status:'invalid'},400);
  let input:unknown;
  try{input=await request.json();}catch{return json({status:'invalid'},400);}
  const data=input&&typeof input==='object'?input as Record<string,unknown>:{};
  const message=typeof data.message==='string'?data.message.trim():'';
  if(message.length<8||message.length>500||data.website) return json({status:'invalid'},400);
  const secret=getSupabaseServerSecret();
  if(!secret)return json({status:'unavailable'},503);
  const forwarded=(request.headers.get('x-vercel-forwarded-for')??request.headers.get('x-forwarded-for')??'').split(',')[0].trim();
  const actor=createHmac('sha256',secret).update('citafuego/home-idea/v1:'+ (isIP(forwarded)?forwarded:'unknown')).digest('hex');
  const {data:result,error}=await createServiceClient().rpc('submit_home_idea',{p_actor:actor,p_body:message});
  if(error||result==='unavailable') return json({status:'unavailable'},503);
  return json({status:result},result==='limited'?429:result==='invalid'?400:200);
}
