import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';
import { MAX_RECEIPT_SERIAL } from '@/lib/fitness-points';

const headers = {'Cache-Control':'private, no-store'};
const error = (status:number, code:string) => NextResponse.json({status:code},{status,headers});

export async function GET(request:Request) {
  const after = new URL(request.url).searchParams.get('after');
  if (after!==null && (!/^\d{1,12}$/.test(after)||Number(after)>MAX_RECEIPT_SERIAL)) return error(400,'invalid');
  if (!getSupabaseServerSecret()) return error(503,'unavailable');
  const auth = await createClient();
  const {data} = await auth.auth.getClaims();
  const {data:result,error:problem} = await createServiceClient().rpc('fitness_points_read_v2',{
    p_owner:after===null ? data?.claims.sub ?? null : null,
    p_after:Number(after ?? 0),
  });
  return problem ? error(503,'unavailable') : NextResponse.json(result,{headers});
}

export async function POST(request:Request) {
  if (request.headers.get('origin')!==new URL(request.url).origin) return error(403,'forbidden');
  const auth=await createClient();
  const {data:{user}}=await auth.auth.getUser();
  if (!user) return error(401,'login');
  if (!getSupabaseServerSecret()) return error(503,'unavailable');
  const {data,error:problem}=await createServiceClient().rpc('fitness_points_redeem',{p_owner:user.id});
  return problem ? error(503,'unavailable') : NextResponse.json({status:data},{headers});
}
