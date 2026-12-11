import { z } from 'zod';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient, getSupabaseServerSecret } from '@/lib/supabase/service';
import { BONUS_COLORS, MAX_RECEIPT_SERIAL } from '@/lib/fitness-points';
import { evaluateActivity, MAX_SAMPLES, TERRITORY_COLORS } from '@/lib/territory-activity';

const uuid = z.string().uuid();
const lat = z.number().min(-85).max(85);
const lon = z.number().min(-180).max(180);
const metadata = {
  name: z.string().trim().min(2).max(40).regex(/^[\p{L}\p{M}\p{N} _.-]+$/u),
  color: z.string().refine(color => TERRITORY_COLORS.includes(color) || BONUS_COLORS.some(swatch=>swatch.color===color)),
};
const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), target: uuid.nullable() }),
  z.object({
    action: z.literal('claim'), attempt: uuid, ...metadata, publish: z.literal(true),
    samples: z.array(z.object({lat,lon,time:z.number().int().min(0).max(8.64e15),accuracy:z.number().min(0).max(5000)})).min(9).max(MAX_SAMPLES),
  }),
  z.object({ action: z.literal('edit'), id: uuid, ...metadata }),
  z.object({ action: z.literal('release'), id: uuid }),
]);

const unavailable = () => NextResponse.json({status:'unavailable'}, {status:503});
const cachedNever = {'Cache-Control':'private, no-store'};
const invalid = () => NextResponse.json({status:'invalid'}, {status:400});

async function readJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0, json = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 600_000) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(chunk.value,{stream:true});
    }
    return JSON.parse(json + decoder.decode()) as unknown;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const keys = ['west','south','east','north'];
  if (keys.some(key => !params.get(key)?.trim())) return invalid();
  const bounds = z.tuple([lon,lat,lon,lat]).safeParse(keys.map(key => Number(params.get(key))));
  if (!bounds.success) return invalid();
  const [west,south,east,north] = bounds.data;
  if (east <= west || north <= south || east-west > 8 || north-south > 8) return invalid();
  if (!getSupabaseServerSecret()) return unavailable();
  const auth = await createClient();
  const {data: claims} = await auth.auth.getClaims();
  const id = uuid.safeParse(claims?.claims.sub);
  const { data, error } = await createServiceClient().rpc('fitness_territory_map',{
    p_owner:id.success ? id.data : null, p_west:west,p_south:south,p_east:east,p_north:north,
  });
  if (error) return unavailable();
  return NextResponse.json({territories:data,authenticated:id.success,serverTime:Date.now()},{headers:cachedNever});
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin ||
      !request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return NextResponse.json({status:'forbidden'},{status:403});
  }
  const auth = await createClient();
  const {data:{user}} = await auth.auth.getUser();
  if (!user) return NextResponse.json({status:'login'},{status:401});
  if (!getSupabaseServerSecret()) return unavailable();
  const parsed = actionSchema.safeParse(await readJson(request));
  if (!parsed.success) return invalid();
  const action = parsed.data;
  const service = createServiceClient();
  if (action.action === 'start') {
    const {data,error} = await service.rpc('fitness_territory_start',{p_owner:user.id,p_target:action.target});
    return error ? unavailable() : NextResponse.json(data,{headers:cachedNever});
  }
  if ('color' in action && BONUS_COLORS.some(swatch=>swatch.color===action.color)) {
    const {data,error}=await service.rpc('fitness_points_read_v2',{p_owner:user.id,p_after:MAX_RECEIPT_SERIAL});
    if (error) return unavailable();
    if (!data?.palette) return NextResponse.json({status:'palette_locked'},{status:403});
  }
  if (action.action === 'claim') {
    const stats = evaluateActivity(action.samples);
    const first = action.samples[0].time, last = action.samples.at(-1)!.time;
    if (!stats.ready || last < first + 40_000 || first < Date.now() - 8*3600*1000 || last > Date.now()+10_000 ||
        action.samples.some((sample,index) => index > 0 && sample.time <= action.samples[index-1].time)) return invalid();
    const {data,error} = await service.rpc('fitness_territory_claim_reward',{
      p_owner:user.id,p_attempt:action.attempt,p_first:new Date(first).toISOString(),p_last:new Date(last).toISOString(),
      p_boundary:{type:'Polygon',coordinates:[stats.coordinates]},p_mode:stats.mode,p_speed:stats.speed,
      p_name:action.name,p_color:action.color,
    });
    return error ? unavailable() : NextResponse.json(data,{headers:cachedNever});
  }
  const release = action.action === 'release';
  const { data, error } = await service.rpc('fitness_territory_edit',{
    p_owner:user.id,p_id:action.id,p_name:release ? '' : action.name,p_color:release ? '' : action.color,p_release:release,
  });
  return error ? unavailable() : NextResponse.json({status:data ? 'ok' : 'target_unavailable'},{headers:cachedNever});
}
