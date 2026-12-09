import {NextResponse} from 'next/server';
import sharp from 'sharp';
import {createClient} from '@/lib/supabase/server';
import {photoLimit,photoPixels} from '@/lib/photo-restoration';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
function config(){
 if(process.env.CODEFORMER_COMMERCIAL_AUTHORIZED!=='true'||!process.env.CODEFORMER_ENDPOINT||!process.env.CODEFORMER_TOKEN)return null;
 try{const endpoint=new URL(process.env.CODEFORMER_ENDPOINT);if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.hash)return null;return {endpoint,token:process.env.CODEFORMER_TOKEN};}catch{return null;}
}
export async function GET(){return json({available:!!config(),model:'CodeFormer',access:'verified_admin_pilot'});}
export async function POST(request:Request){
 const provider=config();if(!provider)return json({error:'provider_unavailable'},503);
 try{
 const auth=await createClient();const {data,error}=await auth.auth.getUser();
 if(error||!data.user)return json({error:'login_required'},401);
 // Only an explicitly provisioned pilot user can incur GPU work until a durable quota is connected.
 if(!data.user.email_confirmed_at||data.user.app_metadata?.codeformer_pilot!==true)return json({error:'pilot_access_required'},403);
 const origin=request.headers.get('origin');if(!origin||origin!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
 const type=request.headers.get('content-type')??'';
 if(!/^image\/(jpeg|png|webp)$/.test(type)||!request.body)return json({error:'invalid_image'},415);
 if(Number(request.headers.get('content-length')||0)>photoLimit)return json({error:'too_large'},413);
 const reader=request.body.getReader();const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>photoLimit){await reader.cancel();return json({error:'too_large'},413);}chunks.push(value);}
 const fidelity=Number(new URL(request.url).searchParams.get('fidelity')??'.8');
 if(!Number.isFinite(fidelity)||fidelity<0||fidelity>1)return json({error:'invalid_fidelity'},400);
 let source:Buffer;
 try{const image=sharp(Buffer.concat(chunks),{limitInputPixels:photoPixels,failOn:'error'});const meta=await image.metadata();if(!['jpeg','png','webp'].includes(meta.format??'')||(meta.pages??1)>1)return json({error:'invalid_image'},415);source=await image.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).jpeg({quality:92}).toBuffer();}catch{return json({error:'invalid_image'},400);}
 const payload=new FormData();payload.append('image',new Blob([new Uint8Array(source)],{type:'image/jpeg'}),'photo.jpg');payload.append('fidelity',String(fidelity));
 const response=await fetch(provider.endpoint,{method:'POST',headers:{Authorization:'Bearer '+provider.token},body:payload,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45_000)});
 if(!response.ok||!/^image\/(jpeg|png|webp)(;|$)/i.test(response.headers.get('content-type')??'')||!response.body)return json({error:'provider_failed'},502);
 const outReader=response.body.getReader();const out:Uint8Array[]=[];let total=0;
 while(true){const {done,value}=await outReader.read();if(done)break;total+=value.byteLength;if(total>8_000_000){await outReader.cancel();return json({error:'provider_output_too_large'},502);}out.push(value);}
 const result=await sharp(Buffer.concat(out),{limitInputPixels:16_000_000,failOn:'error'}).rotate().jpeg({quality:94}).toBuffer();
 return new Response(new Uint8Array(result),{headers:{...headers,'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','X-Restoration-Model':'CodeFormer'}});
 }catch{return json({error:'restoration_failed'},502);}
}
