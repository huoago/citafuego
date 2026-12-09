import { getAdminAccess } from '@/lib/admin/auth';
import { observatoryRange, observatoryRoles } from '@/lib/admin/observatory';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
export async function GET(request:Request) {
  const auth=await getAdminAccess(observatoryRoles);
  if(auth.state!=='allowed')return Response.json({error:'forbidden'},{status:auth.state==='unauthenticated'?401:403,headers});
  const query=new URL(request.url).searchParams;
  const range=observatoryRange(query.get('period')??undefined,query.get('from')??undefined,query.get('to')??undefined);
  if(query.get('period')==='custom'&&range.period!=='custom')return Response.json({error:'invalid_period'},{status:400,headers});
  const result=await auth.admin.rpc('admin_merchant_observatory',{p_from:range.from,p_to:range.to});
  if(result.error||!result.data)return Response.json({error:'metrics_unavailable'},{status:503,headers});
  return Response.json({data:result.data,range},{headers});
}
