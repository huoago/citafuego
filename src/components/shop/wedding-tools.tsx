'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

const WEDDING_CHECKLIST: readonly { section: string; items: string[] }[] = [
  { section: 'Presupuesto y fechas', items: ['Definir presupuesto total', 'Elegir fecha', 'Hacer lista de invitados', 'Reservar lugar', 'Contratar fotógrafo'] },
  { section: 'Invitaciones y comunicación', items: ['Diseñar invitaciones', 'Enviar invitaciones', 'Confirmar asistencias (RSVP)', 'Crear mesa de regalos', 'Preparar mapa o indicaciones'] },
  { section: 'Vestuario y estética', items: ['Elegir vestido', 'Elegir traje', 'Coordinación de damas y caballeros', 'Prueba de peinado y maquillaje', 'Flores y decoración'] },
  { section: 'Ceremonia', items: ['Confirmar oficiante', 'Elegir lecturas y votos', 'Elegir música', 'Ensayar la ceremonia', 'Preparar anillos'] },
  { section: 'Recepción', items: ['Elegir menú', 'Pastel de bodas', 'Música o DJ', 'Plan de asientos', 'Brindis y discursos'] },
  { section: 'Última semana', items: ['Confirmar proveedores', 'Empacar lo necesario', 'Designar coordinador del día', 'Descansar y disfrutar'] },
];

export function WeddingPlanner(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=18;
      doc.setFillColor(157,23,77);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Planificador de boda',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      WEDDING_CHECKLIST.forEach((s)=>{
        if(y>H-30){doc.addPage();y=22;}
        doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(157,23,77);
        doc.text(s.section,M,y);y+=7;
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(50,50,50);
        s.items.forEach((it)=>{
          if(y>H-16){doc.addPage();y=22;}
          doc.rect(M,y-3,4,4);
          doc.text(it,M+7,y);
          y+=7;
        });
        y+=4;
      });
      saveEditionPdf(doc, 'planificador-boda.pdf', edition);
      setNotice('Planificador descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>Checklist de planificación de boda con casillas de verificación.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export function TableCards(){
  const edition = usePurchasedEdition();
  const [guests,setGuests]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Tarjetas de mesa',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      const names = guests.split('\n').map((line) => line.trim()).filter(Boolean);
      const cw=80,ch=32,gx=8,gy=6;
      for(let i=0;i<12;i++){
        const col=i%2,row=Math.floor(i/2);
        const x=M+col*(cw+gx),y=15+row*(ch+gy);
        // double frame
        doc.setDrawColor(30,64,175);doc.setLineWidth(0.7);doc.roundedRect(x,y,cw,ch,3,3);
        doc.setLineWidth(0.25);doc.roundedRect(x+2,y+2,cw-4,ch-4,2,2);
        doc.setFont('times','bold');doc.setFontSize(13);doc.setTextColor(30,64,175);
        doc.text(`Mesa ${i+1}`,x+cw/2,y+11,{align:'center'});
        doc.setDrawColor(30,64,175);doc.setLineWidth(0.3);
        doc.line(x+10,y+14,x+cw-10,y+14);
        doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(60,60,60);
        doc.text(names[i] || 'Nombre del invitado',x+cw/2,y+22,{align:'center',maxWidth:cw-10});
      }
      saveEditionPdf(doc, 'tarjetas-mesa-boda.pdf', edition);
      setNotice('Tarjetas descargadas (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>12 tarjetas de mesa imprimibles. Escribe hasta 12 nombres, uno por línea.</p>
    <label>Nombres de invitados<textarea rows={5} value={guests} onChange={(event)=>setGuests(event.target.value)} maxLength={380}/></label>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
