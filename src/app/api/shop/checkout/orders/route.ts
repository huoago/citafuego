import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/service';
import { SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';

const sessionSchema=z.object({session:z.string().uuid()});
const headers={'Cache-Control':'private, no-store'};

export async function POST(request:Request) {
  if(request.headers.get('origin')!==new URL(request.url).origin) return NextResponse.json({error:'invalid_origin'},{status:403,headers});
  const input=sessionSchema.safeParse(await request.json().catch(()=>null));
  if(!input.success) return NextResponse.json({error:'invalid_request'},{status:400,headers});
  try {
    const {data,error}=await createServiceClient().rpc('shop_list_orders',{p_session:input.data.session});
    if(error || !Array.isArray(data)) throw Error('orders_unavailable');
    const response=NextResponse.json({orders:data},{headers});
    if(data.some(row=>row.status==='captured')) response.cookies.set(SHOP_BUYER_COOKIE,input.data.session,{
      path:'/shop',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:30*24*60*60,
    });
    return response;
  } catch {
    return NextResponse.json({error:'orders_unavailable'},{status:503,headers});
  }
}
