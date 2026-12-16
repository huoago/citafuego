'use client';
import { astrologyEntertainment } from '@/lib/astro/disclosures';
import { isLaunchSku } from '@/lib/shop/launch-catalog';
import { shopFreeAccess } from '@/lib/features/free-access';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SiteText } from '@/components/site-language';
import { astroProducts, type AstroProduct } from '@/lib/astro/report-catalog';
import type { ReportFields } from '@/lib/astro/report-input';
import type { CulturalReport } from '@/lib/astro/cultural-reports';
import { downloadArtwork } from '@/lib/gifts/artwork';

const draftKey = (sku: AstroProduct) => 'cf-report-draft:' + sku;

export function usePaidReport(sku: AstroProduct, order?: string) {
  const freeAccess = shopFreeAccess || !isLaunchSku(sku);
  const [report,setReport] = useState<CulturalReport>();
  const [fields,setFields] = useState<ReportFields>();
  const [edition,setEdition] = useState<string>();
  const [draft,setDraft] = useState<ReportFields>();
  const [canBuy,setCanBuy] = useState(false);
  const [busy,setBusy] = useState(Boolean(order));
  const [error,setError] = useState('');
  const current = useRef<AbortController | null>(null);

  const generate = useCallback(async (input: ReportFields, draw = false) => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    setReport(undefined);
    try {
      const result = await fetch('/shop/report/'+sku,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:input,order,...(draw?{draw:true}:{})}),
        signal:controller.signal,
      });
      const data=await result.json().catch(()=>null) as {report?:CulturalReport;fields?:ReportFields;message?:string;error?:string;edition?:string;canBuy?:boolean} | null;
      if (!result.ok || !data?.report) throw Error(data?.error==='payment_required' ? 'Verifica la compra desde Mis pedidos.' : data?.message ?? 'No se pudo generar el informe.');
      if (!controller.signal.aborted) { setFields(data.fields ?? input); setReport(data.report); setEdition(data.edition); setCanBuy(data.canBuy===true); }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'No se pudo generar el informe.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  },[sku,order]);

  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(async ()=>{
      if(!order) return;
      setBusy(true);
      try {
        const result=await fetch('/shop/report/'+sku,{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order,existing:true}),signal:controller.signal,
        });
        if(controller.signal.aborted) return;
        if(result.status===409) {
          const saved=JSON.parse(sessionStorage.getItem(draftKey(sku)) ?? 'null');
          if(saved?.when>Date.now()-60*60*1000 && saved.fields) setDraft(saved.fields);
          return;
        }
        const data=await result.json() as {report?:CulturalReport;edition?:string};
        if(result.ok&&data.report&&!controller.signal.aborted) {setReport(data.report);setEdition(data.edition);}
        else if(!controller.signal.aborted) setError('No se pudo abrir el informe. Verifica la compra en Mis pedidos.');
      } catch {
        if(!controller.signal.aborted) setError('No se pudo consultar el informe. Inténtalo de nuevo.');
      } finally {
        if(!controller.signal.aborted) setBusy(false);
      }
    },0);
    return ()=>{clearTimeout(timer);controller.abort();current.current?.abort();};
  },[order,sku]);

  function rememberDraft() {
    if (!fields) return;
    try { sessionStorage.setItem(draftKey(sku),JSON.stringify({fields,when:Date.now()})); } catch {}
  }

  async function download() {
    if ((!order && !freeAccess) || !report || busy) return;
    setBusy(true);setError('');
    try {
      const result=await fetch('/shop/report/'+sku,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({order,fields:order ? undefined : fields,download:true})});
      if (!result.ok) throw Error(result.status===403 ? 'Verifica la compra desde Mis pedidos.' : 'No se pudo descargar el informe.');
      const file=result.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'citafuego-informe.pdf';
      downloadArtwork(await result.blob(),file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo descargar el informe.');
    } finally { setBusy(false); }
  }
  return { report,edition,draft,busy,error,canBuy,generate,download,rememberDraft };
}

export function ReportResult({sku,order,access,embedded=false}: {sku:AstroProduct;order?:string;access:ReturnType<typeof usePaidReport>;embedded?:boolean}) {
  const {report,edition,draft,busy,error,canBuy,generate,download,rememberDraft}=access;
  const freeAccess = shopFreeAccess || !isLaunchSku(sku);
  const slug=astroProducts[sku].slug;
  return <>
    {busy && <p role="status"><SiteText copy={{es:'Preparando informe…',en:'Preparing report…',pt:'Preparando relatório…',zh:'正在准备报告…'}}/></p>}
    {error && <p className="astroError" role="alert">{error}</p>}
    {order && draft && !report && !busy && <button type="button" className="ghostButton" onClick={()=>void generate(draft)}>
      <SiteText copy={{es:'Usar los datos de mi vista previa',en:'Use my preview inputs',pt:'Usar os dados da prévia',zh:'使用预览时的输入生成收藏版'}}/>
    </button>}
    {report && <section className="astroResult" data-report-mode={order ? 'purchased' : freeAccess ? 'free' : 'preview'}>
      <h2>{report.title}</h2>
      <p>{report.subtitle}</p>
      <p><SiteText copy={astrologyEntertainment}/></p>
      {edition && <p><Link href={'/shop/verify?n='+edition}><SiteText copy={{es:'Verificar edición',en:'Verify edition',pt:'Verificar edição',zh:'核验收藏版'}}/> <code>{edition}</code></Link></p>}
      <div className="astroReportSections">{report.sections.map((section,index)=><article className="astroReadingCard" key={index}>
        <h3>{section.title}</h3>{section.lines.map((line,i)=><p key={i}>{line}</p>)}
      </article>)}</div>
      {(order || freeAccess) && !embedded ? <button className="ctaButton" type="button" onClick={()=>void download()} disabled={busy}>
        <SiteText copy={{es:'Descargar informe PDF',en:'Download PDF report',pt:'Baixar relatório PDF',zh:'下载完整报告 PDF'}}/>
      </button> : !embedded && <div className="giftPanel">
        <p><SiteText copy={canBuy ? {es:'Vista previa. La compra desbloquea el informe completo y su PDF.',
          en:'Preview. Purchase unlocks the complete report and PDF.',
          pt:'Prévia. A compra libera o relatório completo e o PDF.',
          zh:'这是部分预览。付款后可阅读完整报告并下载 PDF。'}
          : {es:'Vista previa. El pago en línea para el informe completo está temporalmente cerrado.',
            en:'Preview. Online payment for the complete report is temporarily unavailable.',
            pt:'Prévia. O pagamento on-line do relatório completo está temporariamente indisponível.',
            zh:'这是部分预览。完整报告暂未开放在线支付。'}}/></p>
        <div className="marketingActions">
          {canBuy && <Link className="ctaButton" href={'/shop/checkout?producto='+slug} onClick={rememberDraft}>
            <SiteText copy={{es:'Comprar informe completo',en:'Buy complete report',pt:'Comprar relatório completo',zh:'购买完整报告'}}/>
          </Link>}
          <Link className="ghostButton" href="/shop/orders" onClick={rememberDraft}>
            <SiteText copy={{es:'Mis pedidos',en:'My orders',pt:'Meus pedidos',zh:'我的订单'}}/>
          </Link>
        </div>
      </div>}
    </section>}
  </>;
}
