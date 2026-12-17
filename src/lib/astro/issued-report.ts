import 'server-only';

import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { createServiceClient } from '@/lib/supabase/service';
import { buildAstroPdf } from './report-pdf';
import type { PaidReport } from './paid-report';

const reportSchema = z.object({
  title:z.string(),subtitle:z.string(),slug:z.string(),
  sections:z.array(z.object({title:z.string(),lines:z.array(z.string())})),
});
const storedReport = z.object({ snapshot:reportSchema, pdf_base64:z.string(), pdf_sha256:z.string() })
  .refine(row=>createHash('sha256').update(Buffer.from(row.pdf_base64,'base64')).digest('hex')===row.pdf_sha256,
    {message:'report_integrity_error'});
type Service=ReturnType<typeof createServiceClient>;
const columns='snapshot,pdf_base64,pdf_sha256';

export async function readIssuedReport(service:Service,id:string) {
  const result=await service.from('shop_issued_reports').select(columns).eq('entitlement_id',id).maybeSingle();
  if(result.error) throw result.error;
  return storedReport.nullable().parse(result.data);
}

export async function issueReport(service:Service,id:string,edition:string,report:PaidReport) {
  const {title,subtitle,sections}=report.report;
  const bytes=Buffer.from(await buildAstroPdf(title,subtitle,sections,{edition,wheel:report.wheel}));
  const pdf_sha256=createHash('sha256').update(bytes).digest('hex');
  const result=await service.from('shop_issued_reports').upsert({
    entitlement_id:id,snapshot:report.report,pdf_base64:bytes.toString('base64'),pdf_sha256,
  },{onConflict:'entitlement_id',ignoreDuplicates:true}).select(columns).maybeSingle();
  if(result.error) throw result.error;
  if(result.data) return storedReport.parse(result.data);
  const issued=await readIssuedReport(service,id);
  if(!issued) throw new Error('report_unavailable');
  return issued;
}
