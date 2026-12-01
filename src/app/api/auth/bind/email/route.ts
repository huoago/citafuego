import {z} from 'zod';
import {createClient} from '@/lib/supabase/server';

const schema=z.object({email:z.string().trim().email().max(254)});

export async function POST(request:Request){
  const s=await createClient();
  const{data:enabled}=await s.rpc('public_feature_enabled',{p_key:'EMAIL_REGISTRATION_ENABLED'});
  if(enabled!==true)return Response.json({error:'email_binding_disabled'},{status:503});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return Response.json({error:'invalid_email'},{status:400});
  const{data:{user}}=await s.auth.getUser();
  if(!user)return Response.json({error:'unauthorized'},{status:401});
  const{error}=await s.auth.updateUser({email:parsed.data.email.toLowerCase()});
  if(error){
    if(error.status===429)return Response.json({error:'rate_limited'},{status:429});
    return Response.json({error:'email_binding_failed'},{status:400});
  }
  return Response.json({ok:true,message:'Revisa tu correo y confirma la dirección para terminar la vinculación.'});
}
