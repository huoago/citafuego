import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import { z } from 'zod';
import { merchantAd,merchantPage } from '@/lib/analytics/merchant-paths';
import { createServiceClient } from '@/lib/supabase/service';

const schema=z.object({metric:z.enum(['page_view','ad_view','ad_click','entry','cart']),value:z.string().min(1).max(125)});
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
  if (metric==='entry'||metric==='cart') {
    const dimension=metric==='cart' ? (SHOP_PRODUCTS.some(product=>product.sku===value) ? 'cart' : null)
      : ['direct','search','social','referral'].includes(value) ? value : null;
    if(!dimension)return new Response(null,{status:204,headers});
    try {
      const result=await createServiceClient().rpc('record_merchant_observatory_signal',{p_metric:metric,p_dimension:dimension});
      return new Response(null,{status:result.error?503:204,headers});
    } catch {return new Response(null,{status:503,headers});}
  }
  const scope=metric==='page_view'?merchantPage(value):merchantAd(value);
  if(!scope) return new Response(null,{status:204,headers});
  try {
    const service=createServiceClient();
    const result=await service.rpc('record_merchant_metric',{p_metric:metric,p_section:scope.section,
      p_dimension:scope.dimension,p_sku:scope.sku});
    if (!result.error&&metric==='page_view'&&['shop','astro','tools'].includes(scope.section)) {
      await service.rpc('record_merchant_observatory_signal',{p_metric:'activity',p_dimension:scope.section});
    }
    return new Response(null,{status:result.error?503:204,headers});
  } catch {return new Response(null,{status:503,headers});}
}
