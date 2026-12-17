'use client';
import { LocalRights } from './local-rights';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { canvasBlob } from '@/lib/gifts/artwork';
import { makePlannerPdf } from '@/lib/shop/planner-document';

export function DigitalPlanner({ calendar = false, sample = false }: { calendar?: boolean; sample?: boolean } = {}){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [year,setYear]=useState(Math.max(2027, new Date().getFullYear()));
  const [title,setTitle]=useState('');
  const [photo,setPhoto]=useState<File|null>(null);
  async function download(){
    setBusy(true);setNotice('');
    try{
      let coverPhoto: { jpeg: Uint8Array; width: number; height: number } | undefined;
      if (calendar && photo && !sample) {
        if (!['image/jpeg','image/png','image/webp'].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
          throw new Error('Usa una foto JPG, PNG o WebP de hasta 5 MB.');
        }
        const bitmap = await createImageBitmap(photo);
        try {
          const cover = document.createElement('canvas');
          const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
          cover.width = Math.max(1, Math.round(bitmap.width * ratio));
          cover.height = Math.max(1, Math.round(bitmap.height * ratio));
          const context = cover.getContext('2d');
          if (!context) throw new Error('No se pudo preparar la foto.');
          context.fillStyle = '#fff';
          context.fillRect(0, 0, cover.width, cover.height);
          context.drawImage(bitmap, 0, 0, cover.width, cover.height);
          const jpeg = new Uint8Array(await (await canvasBlob(cover, 'image/jpeg')).arrayBuffer());
          coverPhoto = {jpeg, width:cover.width, height:cover.height};
        } finally { bitmap.close(); }
      }
      const doc = makePlannerPdf({year, calendar, title, sample, photo:coverPhoto});
      saveEditionPdf(doc, `${sample ? 'muestra-' : ''}${calendar ? 'calendario' : 'agenda'}-${year}.pdf`, edition);
      setNotice('Archivo PDF descargado.');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  const [consent,setConsent]=useState(false);
  return <div className="giftPanel">
    <label>Año<input type="number" value={year} onChange={e=>setYear(Number(e.target.value))} min={2024} max={2035}/></label>
    {!sample && <label>Título de portada<input value={title} maxLength={48} onChange={(event)=>setTitle(event.target.value)}/></label>}
    {calendar && !sample && <>
      <label>Foto de portada opcional<input type="file" accept="image/jpeg,image/png,image/webp"
        onChange={(event)=>setPhoto(event.target.files?.[0] ?? null)}/></label>
    </>}
    <p>{sample ? 'Descarga enero en A4 para comprobar el tamaño y el espacio de escritura.' : calendar ? 'Calendario de 12 meses con portada personalizada.' : 'Agenda de 12 meses y planificador semanal reutilizable.'}</p>
    {!sample && <LocalRights onChange={setConsent}/>}
    <button className="ctaButton" disabled={busy || (!sample && !consent)} onClick={download}>{busy?'Generando…':sample ? 'Descargar muestra PDF' : calendar ? 'Descargar calendario PDF' : 'Descargar agenda PDF'}</button>
    {notice?<p className="giftHint" role="status">{notice}</p>:null}
  </div>;
}

export function HabitTracker(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const HABITS=['Beber agua','Hacer ejercicio','Leer 20 min','Dormir 8h','Meditar','Escribir','No azúcar','Caminar'] as const;
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(22,101,52);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Seguimiento de hábitos',W/2,130,{align:'center'});
      doc.addPage();
      doc.setTextColor(30,30,30);
      // 31-day tracking grid
      let y=20;
      doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(22,101,52);
      doc.text('Mes de seguimiento',M,y);
      y+=8;
      doc.setFontSize(7);doc.setTextColor(90,90,90);
      for(let d=1;d<=31;d++)doc.text(String(d),M+24+d*5.2,20,{align:'center'});
      doc.setDrawColor(200,200,200);doc.setLineWidth(0.15);
      HABITS.forEach((h,hi)=>{
        const hy=28+hi*10;
        doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(40,40,40);
        doc.text(h,M,hy+3);
        for(let d=1;d<=31;d++){
          doc.rect(M+22+d*5.2,hy,4.6,4.6);
        }
      });
      saveEditionPdf(doc, 'seguimiento-habitos.pdf', edition);
      setNotice('Plantilla descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>Plantilla de 31 días con {HABITS.length} hábitos y casillas de seguimiento.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
