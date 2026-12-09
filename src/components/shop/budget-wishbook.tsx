'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export function BudgetTemplate(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const CATS=['Vivienda','Alimentación','Transporte','Servicios','Salud','Educación','Entretenimiento','Ahorro','Otros'] as const;
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Presupuesto personal',W/2,130,{align:'center'});
      doc.addPage();
      doc.setTextColor(30,30,30);
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(30,64,175);
      doc.text('Plan mensual',M,20);
      // header
      doc.setFontSize(8);doc.setTextColor(90,90,90);
      doc.text('Categoría',M,28);doc.text('Presupuesto',W-70,28,{align:'right'});doc.text('Real',W-30,28,{align:'right'});
      doc.setDrawColor(180,180,180);doc.setLineWidth(0.3);doc.line(M,30,W-M,30);
      let y=34;
      CATS.forEach((c)=>{
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(40,40,40);
        doc.text(c,M,y);
        doc.rect(W-80,y-4,40,6);doc.rect(W-36,y-4,24,6);
        y+=11;
      });
      doc.setDrawColor(180,180,180);doc.line(M,y,W-M,y);y+=6;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(30,64,175);
      doc.text('Total',M,y);doc.text('S/',W-70,y,{align:'right'});doc.text('S/',W-30,y,{align:'right'});
      saveEditionPdf(doc, 'plantilla-presupuesto.pdf', edition);
      setNotice('Plantilla descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>Plantilla de presupuesto mensual con categorías y columnas de seguimiento.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}

export const WISH_PROMPTS: readonly string[] = [
  'Un lugar que sueñan visitar juntos',
  'Una habilidad que quieren aprender en pareja',
  'Un hábito que quieren construir juntos',
  'Una tradición que quieren empezar',
  'Un plato que quieren cocinar juntos',
  'Una meta de ahorro compartida',
  'Un libro que quieren leer los dos',
  'Un proyecto de hogar que les ilusiona',
  'Una aventura que quieren vivir',
  'Un idioma que quieren practicar',
  'Una película o serie para ver juntos',
  'Un deporte o actividad física en pareja',
  'Una forma de celebrar sus logros',
  'Un lugar de su ciudad por descubrir',
  'Una causa o voluntariado compartido',
  'Un ritual de fin de semana',
  'Una manera de sorprenderse mutuamente',
  'Un recuerdo que quieren crear este año',
  'Una palabra que defina su relación',
  'Un sueño a 5 años',
  'Una meta de bienestar juntos',
  'Un viaje en transporte que nunca han hecho',
  'Una receta de la infancia que quieren recrear',
  'Un hobby que quieren retomar',
  'Una forma de agradecerse cada semana',
  'Un espacio del hogar que quieren renovar',
  'Una lista de música en común',
  'Un reto mensual para crecer',
  'Una meta de ahorro para un regalo grande',
  'Un momento del año para reconectar',
];

export function WishBook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(157,23,77);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Manual de deseos en pareja',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      WISH_PROMPTS.forEach((p,i)=>{
        if(y>H-24){doc.addPage();y=22;}
        doc.setFillColor(253,242,248);doc.roundedRect(M,y-9,W-M*2,20,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(157,23,77);
        doc.text(`${i+1}. ${p}`,M+8,y+2);
        y+=24;
      });
      saveEditionPdf(doc, 'manual-deseos-pareja.pdf', edition);
      setNotice('Manual descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{WISH_PROMPTS.length} preguntas de reflexión y metas para parejas.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
