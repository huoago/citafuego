import { requireModuleEnabled } from '@/lib/features/modules';
import { z } from 'zod';import { getAuthenticatedUserId } from '@/lib/auth/server';import { createClient } from '@/lib/supabase/server';
const schema=z.object({response:z.enum(['accepted','declined','cancelled'])});
export async function POST(request:Request,{params}:{params:Promise<{proposalId:string}>}){ const gate=await requireModuleEnabled('CHAT_ENABLED');if(!gate.ok)return gate.response;
const u=await getAuthenticatedUserId();if(!u)return Response.json({error:'unauthorized'},{status:401});const{proposalId}=await params;const p=schema.safeParse(await request.json().catch(()=>null));if(!p.success)return Response.json({error:'invalid_payload'},{status:400});const s=await createClient();const{data,error}=await s.rpc('respond_date_proposal',{p_proposal:proposalId,p_response:p.data.response});if(error)return Response.json({error:'response_failed'},{status:409});return Response.json(data??{ok:true});}
