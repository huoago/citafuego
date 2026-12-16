import { shopFreeAccess } from '@/lib/features/free-access';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { buildAstroPdf } from '@/lib/astro/report-pdf';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { isAstroProduct } from '@/lib/astro/report-catalog';
import { buildPaidReport, newTarotFields, previewPaidReport } from '@/lib/astro/paid-report';
import { issueReport, readIssuedReport } from '@/lib/astro/issued-report';
import { createServiceClient } from '@/lib/supabase/service';
import { findPurchasedEditionRecord } from '@/lib/shop/ownership';
import { SHOP_BUYER_COOKIE } from '@/lib/shop/product-delivery';
import { editionFilename } from '@/lib/shop/edition-number';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import { shopPaymentOptions } from '@/lib/shop/payment-options';
import { getDigitalPrices } from '@/lib/shop/prices-server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const uuid = z.string().uuid();
const inputSchema = z.object({
  fields:z.record(z.string().max(25),z.string().max(160)).refine(value=>Object.keys(value).length<=14).optional(),
  order:uuid.optional(),draw:z.literal(true).optional(),download:z.literal(true).optional(),existing:z.literal(true).optional(),
});

function error(name:string,status:number,message?:string) {
  return Response.json({error:name,...(message ? {message} : {})},{status,headers});
}

export async function POST(request: Request, {params}: {params:Promise<{sku:string}>}) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return error('invalid_origin',403);
  const {sku}=await params;
  if(!isAstroProduct(sku)) return error('not_found',404);
  const freeAccess = shopFreeAccess || !isLaunchSku(sku);
  const raw=await request.text().catch(()=>'');
  let value:unknown;
  try {if(raw.length<=4096) value=JSON.parse(raw);} catch {}
  const input=inputSchema.safeParse(value);
  if(!input.success) return error('invalid_request',400);
  const {order,draw,download,existing,fields:submitted}=input.data;

  const build=()=>{
    const fields=draw && sku==='ASTRO_TAROT_REPORT' ? newTarotFields() : submitted ?? {};
    return {fields,report:buildPaidReport(sku,fields)};
  };
  if(!order) {
    if(existing || (download && !freeAccess)) return error('payment_required',403);
    try {
      const {report,fields}=build();
      if (freeAccess) {
        if (download) {
          const { title, subtitle, sections, slug } = report.report;
          const pdf = await buildAstroPdf(title, subtitle, sections, { wheel: report.wheel });
          return new Response(pdf, { headers: { ...headers, 'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="citafuego-${slug}.pdf"` } });
        }
        return Response.json({ report: report.report, fields }, { headers });
      }
      const price = (await getDigitalPrices())[sku];
      const amount = price?.amountMinor ?? SHOP_PRODUCTS.find(product => product.sku === sku)?.priceMinor ?? 0;
      const payment = price?.active !== false ? await shopPaymentOptions([sku], amount) : null;
      const canBuy = Boolean(payment && (payment.mercadoPago || payment.paypal || payment.yape));
      return Response.json({report:previewPaidReport(report),canBuy,...(draw ? {fields} : {})},{headers});
    } catch(cause) {
      return error('invalid_report_inputs',422,cause instanceof Error?cause.message:undefined);
    }
  }

  const owner=uuid.safeParse((await cookies()).get(SHOP_BUYER_COOKIE)?.value);
  if(!owner.success) return error('payment_required',403);
  try {
    const service=createServiceClient();
    const edition=await findPurchasedEditionRecord(service,order,owner.data,sku);
    if(!edition) return error('payment_required',403);
    let issued=await readIssuedReport(service,edition.id);
    if(!issued) {
      if(existing) return error('report_not_issued',409);
      let prepared:ReturnType<typeof build>;
      try {prepared=build();}
      catch(cause) {return error('invalid_report_inputs',422,cause instanceof Error?cause.message:undefined);}
      issued=await issueReport(service,edition.id,edition.number,prepared.report);
    }
    if(download) {
      const filename=editionFilename('citafuego-'+issued.snapshot.slug+'.pdf',edition.number);
      return new Response(new Uint8Array(Buffer.from(issued.pdf_base64,'base64')),{headers:{...headers,
        'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${filename}"`}});
    }
    return Response.json({report:issued.snapshot,edition:edition.number,sha256:issued.pdf_sha256},{headers});
  } catch {
    return error('order_unavailable',503);
  }
}
