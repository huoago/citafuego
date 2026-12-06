import { cookies } from 'next/headers';
import { z } from 'zod';
import { isAstroProduct } from '@/lib/astro/report-catalog';
import { buildPaidReport, newTarotFields, previewPaidReport } from '@/lib/astro/paid-report';
import { buildAstroPdf } from '@/lib/astro/report-pdf';
import { createServiceClient } from '@/lib/supabase/service';
import { findPurchasedEdition } from '@/lib/shop/ownership';
import { SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';
import { editionFilename } from '@/lib/shop/edition-number';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const uuid = z.string().uuid();
const inputSchema = z.object({
  fields:z.record(z.string().max(25),z.string().max(160)).refine(value=>Object.keys(value).length<=14).optional(),
  order:uuid.optional(), draw:z.literal(true).optional(), download:z.literal(true).optional(),
});

export async function POST(request: Request, {params}: {params:Promise<{sku:string}>}) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({error:'invalid_origin'},{status:403,headers});
  }
  const {sku} = await params;
  if (!isAstroProduct(sku)) return Response.json({error:'not_found'},{status:404,headers});
  const raw = await request.text().catch(()=>'');
  let value: unknown;
  try { if (raw.length<=4096) value=JSON.parse(raw); } catch {}
  const input = inputSchema.safeParse(value);
  if (!input.success) return Response.json({error:'invalid_request'},{status:400,headers});
  const {order,draw,download} = input.data;
  let edition: string | null = null;
  if (order) {
    const owner = uuid.safeParse((await cookies()).get(SHOP_BUYER_COOKIE)?.value);
    try {
      if (owner.success) edition=await findPurchasedEdition(createServiceClient(),order,owner.data,sku);
    } catch {
      return Response.json({error:'order_unavailable'},{status:503,headers});
    }
  }
  if ((order || download) && !edition) return Response.json({error:'payment_required'},{status:403,headers});

  const fields = draw && sku==='ASTRO_TAROT_REPORT' ? newTarotFields() : input.data.fields ?? {};
  let report: ReturnType<typeof buildPaidReport>;
  try { report=buildPaidReport(sku,fields); }
  catch (cause) { return Response.json({error:'invalid_report_inputs',message:cause instanceof Error ? cause.message : undefined},{status:422,headers}); }
  if (edition && download) {
    const file = await buildAstroPdf(report.report.title,report.report.subtitle,report.report.sections,{edition,wheel:report.wheel});
    const name = editionFilename('citafuego-'+report.report.slug+'.pdf',edition);
    return new Response(file,{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${name}"`}});
  }
  return Response.json({ report:edition ? report.report : previewPaidReport(report), ...(draw ? {fields} : {}) },{headers});
}
