import { z } from 'zod';
import { requireAdmin } from '@/lib/admin/auth';
import { createServiceClient } from '@/lib/supabase/service';
import { adMimeTypes,adMediaBucket } from '@/lib/gifts/ad-slots';

const schema=z.object({type:z.enum(['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
  size:z.number().int().positive().max(20*1024*1024)});
const headers={'Cache-Control':'private, no-store'};

export async function POST(request:Request) {
  if(request.headers.get('origin')!==new URL(request.url).origin) return Response.json({error:'origin'},{status:403,headers});
  const auth=await requireAdmin(['super_admin','growth','content','finance']);
  if(!auth) return Response.json({error:'forbidden'},{status:403,headers});
  const input=schema.safeParse(await request.json().catch(()=>null));
  if(!input.success || (input.data.type.startsWith('image/') && input.data.size>5*1024*1024)) {
    return Response.json({error:'invalid_media'},{status:400,headers});
  }
  try {
    const bucket=createServiceClient().storage.from(adMediaBucket);
    const path=crypto.randomUUID()+'.'+adMimeTypes[input.data.type];
    const result=await bucket.createSignedUploadUrl(path,{upsert:false});
    if(result.error || !result.data) throw Error('upload_unavailable');
    return Response.json({path,token:result.data.token,url:bucket.getPublicUrl(path).data.publicUrl},{headers});
  } catch {return Response.json({error:'upload_unavailable'},{status:503,headers});}
}
