'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

const STYLES: readonly { id: string; name: string; c1: string; c2: string; accent: string }[] = [
  { id: 'logro', name: 'Logro', c1: '#f0f9ff', c2: '#e0f2fe', accent: '#0369a1' },
  { id: 'excelencia', name: 'Excelencia', c1: '#fefce8', c2: '#fde68a', accent: '#a16207' },
  { id: 'amistad', name: 'Amistad', c1: '#fdf2f8', c2: '#fbcfe8', accent: '#9d174d' },
  { id: 'gratitud', name: 'Gratitud', c1: '#f0fdf4', c2: '#bbf7d0', accent: '#15803d' },
  { id: 'equipo', name: 'Equipo', c1: '#f5f3ff', c2: '#ddd6fe', accent: '#6d28d9' },
  { id: 'cumple', name: 'Cumpleaños', c1: '#fff7ed', c2: '#fed7aa', accent: '#c2410c' },
  { id: 'graduacion', name: 'Graduación', c1: '#eff6ff', c2: '#bfdbfe', accent: '#1d4ed8' },
  { id: 'familia', name: 'Familia', c1: '#fef2f2', c2: '#fecaca', accent: '#b91c1c' },
  { id: 'estrella', name: 'Estrella', c1: '#faf5ff', c2: '#e9d5ff', accent: '#7e22ce' },
  { id: 'oro', name: 'Oro', c1: '#fefce8', c2: '#fef08a', accent: '#854d0e' },
];

export function CertificatePack(){
  const edition = usePurchasedEdition();
  const [style,setStyle]=useState(STYLES[0]);
  const [name,setName]=useState('');
  const [reason,setReason]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=20;
      doc.setFillColor(255,255,255);doc.rect(0,0,W,H,'F');
      doc.setDrawColor(style.accent);doc.setLineWidth(1.2);doc.roundedRect(M,20,W-M*2,H-40,6,6);
      doc.setFillColor(style.c1);doc.rect(M+3,23,W-M*2-6,H-46,'F');
      doc.setTextColor(style.accent);doc.setFont('helvetica','bold');doc.setFontSize(34);
      doc.text('Certificado',W/2,70,{align:'center'});
      doc.setTextColor(40,40,40);doc.setFontSize(14);doc.setFont('helvetica','normal');
      doc.text('Se otorga a',W/2,100,{align:'center'});
      doc.setFont('helvetica','bold');doc.setFontSize(26);doc.setTextColor(style.accent);
      doc.text(name||'[Nombre]',W/2,120,{align:'center'});
      doc.setFont('helvetica','normal');doc.setFontSize(12);doc.setTextColor(40,40,40);
      doc.text(reason||'por su dedicación y logros',W/2,140,{align:'center'});
      doc.setDrawColor(style.accent);doc.setLineWidth(0.5);
      doc.line(M+40,190,W-M-40,190);
      doc.setFontSize(10);doc.setTextColor(90,90,90);
      doc.text('Firma',W/2,196,{align:'center'});
      doc.text(new Date().toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'}),W/2,205,{align:'center'});
      saveEditionPdf(doc, 'certificado.pdf', edition);
      setNotice('Certificado descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <div className="giftTemplateGrid">{STYLES.map(s=><button key={s.id} type="button" className={`giftTemplateCard ${style.id===s.id?'selected':''}`} onClick={()=>setStyle(s)} style={{background:`linear-gradient(135deg,${s.c1},${s.c2})`,color:s.accent}}><span>{s.name}</span></button>)}</div>
    <label>Nombre<input value={name} onChange={e=>setName(e.target.value)} placeholder="Ana"/></label>
    <label>Motivo<input value={reason} onChange={e=>setReason(e.target.value)} placeholder="por su dedicación"/></label>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar certificado PDF' : 'Descargar certificado PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">10 estilos de certificado editables. Uso personal, no es un título oficial.</p>
  </div>;
}
