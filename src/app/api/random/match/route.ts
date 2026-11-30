import { requireModuleEnabled } from '@/lib/features/modules';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
const schema=z.object({mode:z.enum(['text','voice','video'])});
export async function POST(request:Request){ const gate=await requireModuleEnabled('SWIPE_ENABLED');if(!gate.ok)return gate.response;
const userId=await getAuthenticatedUserId();if(!userId)return Response.json({error:'unauthorized'},{status:401});const p=schema.safeParse(await request.json());if(!p.success)return Response.json({error:'invalid_payload'},{status:400});const s=await createClient();const{data,error}=await s.rpc('join_random_match',{p_mode:p.data.mode});if(error){const code=error.message.includes('verified_profile_required')?'verified_profile_required':error.message.includes('invalid_mode')?'invalid_mode':'random_match_failed';return Response.json({error:code},{status:code==='verified_profile_required'?403:400})}const status=(data as {status?:string}|null)?.status;await s.from('analytics_events').insert({user_id:userId,event_name:status==='matched'?'random_matched':'random_join',properties:{mode:p.data.mode}});return Response.json(data)}
export async function DELETE(){ const gate=await requireModuleEnabled('SWIPE_ENABLED');if(!gate.ok)return gate.response;
const userId=await getAuthenticatedUserId();if(!userId)return Response.json({error:'unauthorized'},{status:401});const s=await createClient();const{data,error}=await s.rpc('cancel_random_queue');if(error)return Response.json({error:'random_cancel_failed'},{status:400});return Response.json(data)}
