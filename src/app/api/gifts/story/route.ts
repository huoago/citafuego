import {NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {createClient} from '@/lib/supabase/server';
import {createServiceClient} from '@/lib/supabase/service';
import {storyEnvelope} from '@/lib/gifts/story';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const validId=/^[A-Za-z0-9_-]{32}$/;
async function user(){const client=await createClient();const {data,error}=await client.auth.getUser();return error?null:data.user;}
export async function POST(request:Request){
 try{
  const owner=await user();if(!owner)return json({error:'login_required'},401);
  if(!owner.email_confirmed_at)return json({error:'verified_account_required'},403);
  const declared=Number(request.headers.get('content-length')||0);if(declared>3_300_000)return json({error:'too_large'},413);
  if(!request.body)return json({error:'invalid'},400);
  const reader=request.body.getReader();let size=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3_300_000){await reader.cancel();return json({error:'too_large'},413);}chunks.push(value);}
  let raw:unknown;try{raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json({error:'invalid'},400);}
  const parsed=storyEnvelope.safeParse(raw);if(!parsed.success)return json({error:'invalid'},400);
  const db=createServiceClient();const {count,error:countError}=await db.from('private_gift_stories').select('id',{count:'exact',head:true}).eq('owner_id',owner.id);
  if(countError)return json({error:'not_available'},503);
  if((count??0)>=10)return json({error:'limit'},429);
  const id=randomBytes(24).toString('base64url');
  const {error}=await db.from('private_gift_stories').insert({id,owner_id:owner.id,envelope:parsed.data});
  return error?json({error:error.message==='gift_story_limit'?'limit':'not_available'},error.message==='gift_story_limit'?429:503):json({id},201);
 }catch{return json({error:'not_available'},503);}
}
export async function GET(request:Request){
 try{
  const params=new URL(request.url).searchParams;
  if(params.get('mine')==='1'){
   const owner=await user();if(!owner)return json({error:'login_required'},401);
   const {data,error}=await createServiceClient().from('private_gift_stories').select('id,created_at,expires_at').eq('owner_id',owner.id).order('created_at',{ascending:false}).limit(10);
   return error?json({error:'not_available'},503):json({stories:data??[]});
  }
  const id=params.get('id')??'';if(!validId.test(id))return json({error:'not_found'},404);
  const {data,error}=await createServiceClient().from('private_gift_stories').select('envelope').eq('id',id).gt('expires_at',new Date().toISOString()).maybeSingle();
  if(error)return json({error:'not_available'},503);
  return data?json(data.envelope):json({error:'not_found'},404);
 }catch{return json({error:'not_available'},503);}
}
export async function DELETE(request:Request){
 try{
  const owner=await user();if(!owner)return json({error:'login_required'},401);
  const id=new URL(request.url).searchParams.get('id')??'';if(!validId.test(id))return json({error:'invalid'},400);
  const {data,error}=await createServiceClient().from('private_gift_stories').delete().eq('id',id).eq('owner_id',owner.id).select('id');
  return error?json({error:'not_available'},503):data?.length?json({ok:true}):json({error:'not_found'},404);
 }catch{return json({error:'not_available'},503);}
}
