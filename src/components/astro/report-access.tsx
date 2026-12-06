'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SiteText } from '@/components/site-language';
import { astroProducts, type AstroProduct } from '@/lib/astro/report-catalog';
import type { ReportFields } from '@/lib/astro/report-input';
import type { CulturalReport } from '@/lib/astro/cultural-reports';
import { downloadArtwork } from '@/lib/gifts/artwork';

const draftKey = (sku: AstroProduct) => 'cf-report-draft:' + sku;

export function usePaidReport(sku: AstroProduct, order?: string) {
  const [report,setReport] = useState<CulturalReport>();
  const [fields,setFields] = useState<ReportFields>();
  const [busy,setBusy] = useState(false);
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
      const data=await result.json() as {report?:CulturalReport;fields?:ReportFields;message?:string;error?:string};
      if (!result.ok || !data.report) throw Error(data.error==='payment_required' ? 'Verifica la compra desde Mis pedidos.' : data.message ?? 'No se pudo generar el informe.');
      if (!controller.signal.aborted) { setFields(data.fields ?? input); setReport(data.report); }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'No se pudo generar el informe.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  },[sku,order]);

  useEffect(()=>{
    if (order) {
      try {
        const draft = JSON.parse(sessionStorage.getItem(draftKey(sku)) ?? 'null');
        if (draft?.when > Date.now() - 60 * 60 * 1000 && draft.fields) {
          const timer = setTimeout(()=>{ void generate(draft.fields); },0);
          return ()=>{ clearTimeout(timer); current.current?.abort(); };
        }
      } catch {}
    }
    return ()=>current.current?.abort();
  },[generate,order,sku]);

  function rememberDraft() {
    if (!fields) return;
    try { sessionStorage.setItem(draftKey(sku),JSON.stringify({fields,when:Date.now()})); } catch {}
  }

  async function download() {
    if (!order || !fields || busy) return;
    setBusy(true);setError('');
    try {
      const result=await fetch('/shop/report/'+sku,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({order,fields,download:true})});
      if (!result.ok) throw Error(result.status===403 ? 'Verifica la compra desde Mis pedidos.' : 'No se pudo descargar el informe.');
      const file=result.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'citafuego-informe.pdf';
      downloadArtwork(await result.blob(),file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo descargar el informe.');
    } finally { setBusy(false); }
  }
  return { report,busy,error,generate,download,rememberDraft };
}

export function ReportResult({sku,order,access}: {sku:AstroProduct;order?:string;access:ReturnType<typeof usePaidReport>}) {
  const {report,busy,error,download,rememberDraft}=access;
  const slug=astroProducts[sku].slug;
  return <>
    {busy && <p role="status"><SiteText copy={{es:'Preparando informe…',en:'Preparing report…',pt:'Preparando relatório…',zh:'正在准备报告…'}}/></p>}
    {error && <p className="astroError" role="alert">{error}</p>}
    {report && <section className="astroResult" data-report-mode={order ? 'purchased' : 'preview'}>
      <h2>{report.title}</h2>
      <p>{report.subtitle}</p>
      <div className="astroReportSections">{report.sections.map((section,index)=><article className="astroReadingCard" key={index}>
        <h3>{section.title}</h3>{section.lines.map((line,i)=><p key={i}>{line}</p>)}
      </article>)}</div>
      {order ? <button className="ctaButton" type="button" onClick={()=>void download()} disabled={busy}>
        <SiteText copy={{es:'Descargar informe PDF',en:'Download PDF report',pt:'Baixar relatório PDF',zh:'下载完整报告 PDF'}}/>
      </button> : <div className="giftPanel">
        <p><SiteText copy={{es:'Vista previa. La compra desbloquea el informe completo y su PDF.',
          en:'Preview. Purchase unlocks the complete report and PDF.',
          pt:'Prévia. A compra libera o relatório completo e o PDF.',
          zh:'这是部分预览。付款后可阅读完整报告并下载 PDF。'}}/></p>
        <div className="marketingActions">
          <Link className="ctaButton" href={'/shop/checkout?producto='+slug} onClick={rememberDraft}>
            <SiteText copy={{es:'Comprar informe completo',en:'Buy complete report',pt:'Comprar relatório completo',zh:'购买完整报告'}}/>
          </Link>
          <Link className="ghostButton" href="/shop/orders" onClick={rememberDraft}>
            <SiteText copy={{es:'Mis pedidos',en:'My orders',pt:'Meus pedidos',zh:'我的订单'}}/>
          </Link>
        </div>
      </div>}
    </section>}
  </>;
}
