import { z } from 'zod';
import { merchantAd,merchantPage } from '@/lib/analytics/merchant-paths';
import { createServiceClient } from '@/lib/supabase/service';

const schema=z.object({metric:z.enum(['page_view','ad_view','ad_click']),value:z.string().min(1).max(125)});
const headers={'Cache-Control':'no-store'};

export async function POST(request:Request) {
  if(request.headers.get('origin')!==new URL(request.url).origin) return new Response(null,{status:403,headers});
  if(/bot|crawler|spider|preview/i.test(request.headers.get('user-agent')??'')) return new Response(null,{status:204,headers});
  const raw=await request.text().catch(()=>'');
  let body:unknown;
  if(raw.length<=512) try {body=JSON.parse(raw);} catch {}
  const input=schema.safeParse(body);
  if(!input.success) return new Response(null,{status:400,headers});
  const {metric,value}=input.data;
  const scope=metric==='page_view'?merchantPage(value):merchantAd(value);
  if(!scope) return new Response(null,{status:204,headers});
  try {
    const result=await createServiceClient().rpc('record_merchant_metric',{p_metric:metric,p_section:scope.section,
      p_dimension:scope.dimension,p_sku:scope.sku});
    return new Response(null,{status:result.error?503:204,headers});
  } catch {return new Response(null,{status:503,headers});}
}
