import { freeAccess } from '@/lib/features/free-access';
import { requireModuleEnabled } from '@/lib/features/modules';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUserId } from '@/lib/auth/server';
const schema=z.object({toUserId:z.string().uuid(),action:z.enum(['pass','like','superfuego'])});
export async function POST(request:Request){ const gate=await requireModuleEnabled('SWIPE_ENABLED');if(!gate.ok)return gate.response;
const userId=await getAuthenticatedUserId();if(!userId)return Response.json({error:'unauthorized'},{status:401});const p=schema.safeParse(await request.json());if(!p.success)return Response.json({error:'invalid_payload'},{status:400});const s=await createClient();const{data,error}=await s.rpc('perform_interaction',{p_to_user:p.data.toUserId,p_action:p.data.action});if(error){const map:[string,number][]=[['daily_like_limit_reached',429],['superfuego_limit_reached',freeAccess ? 429 : 402],['superfuego_required',402],['verified_sender_required',403],['blocked_pair',403],['target_unavailable',404],['profile_not_active',403],['invalid_target',400]];const hit=map.find(([x])=>error.message.includes(x));return Response.json({error:hit?.[0]??'interaction_failed'},{status:hit?.[1]??400})}await s.from('analytics_events').insert({user_id:userId,event_name:`profile_${p.data.action}`,properties:{targetUserId:p.data.toUserId,matched:Boolean((data as {matched?:boolean}|null)?.matched)}});return Response.json(data)}
