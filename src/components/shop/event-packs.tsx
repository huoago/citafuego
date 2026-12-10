'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export function BirthdayPrintPack(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(219,39,119);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('times','bold');doc.setFontSize(22);
      doc.text('Kit de fiesta de cumpleaños',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      // banner flags (triangles) on a string
      doc.setFont('times','bold');doc.setFontSize(14);doc.setTextColor(219,39,119);
      doc.text('Banderines (recortar)',M,20);
      const letters='FELIZ CUMPLE';
      doc.setDrawColor(120,53,15);doc.setLineWidth(0.4);
      doc.line(M,22,W-M-0,22);
      letters.split('').forEach((ch,i)=>{
        const x=M+i*15,y=24;
        doc.setFillColor(252,231,243);doc.setDrawColor(219,39,119);doc.setLineWidth(0.3);
        doc.triangle(x,y,x+14,y,x+7,y+20,'FD');
        doc.setFontSize(12);doc.setTextColor(219,39,119);doc.text(ch,x+7,y+9,{align:'center'});
      });
      // place cards + cake topper
      let y=60;
      doc.setFont('times','bold');doc.setFontSize(14);doc.setTextColor(219,39,119);
      doc.text('Tarjetas de lugar',M,y);y+=8;
      for(let i=0;i<6;i++){
        const x=M+(i%3)*60,yy=y+Math.floor(i/3)*24;
        doc.setDrawColor(219,39,119);doc.setLineWidth(0.6);doc.roundedRect(x,yy,55,20,3,3);
        doc.setLineWidth(0.25);doc.roundedRect(x+1.5,yy+1.5,52,17,2,2);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
        doc.text('Invitado',x+5,yy+12);
      }
      y+=60;
      doc.setFont('times','bold');doc.setFontSize(14);doc.setTextColor(219,39,119);
      doc.text('Topper para pastel (recortar)',M,y);y+=8;
      doc.setFillColor(252,231,243);doc.setDrawColor(219,39,119);doc.setLineWidth(0.6);
      doc.circle(W/2,y+20,30,'FD');
      doc.setFontSize(14);doc.setTextColor(219,39,119);doc.text('¡Feliz\nCumpleaños!',W/2,y+20,{align:'center'});
      saveEditionPdf(doc, 'kit-fiesta-cumpleanos.pdf', edition);setNotice('Kit descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>Banderines, tarjetas de lugar y topper de pastel imprimibles.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

const TEAM_GAMES: readonly { title: string; how: string }[] = [
  { title: 'Dos verdades y una mentira', how: 'Cada uno comparte 2 verdades y 1 mentira; el grupo adivina la falsa.' },
  { title: 'Torre de papel', how: 'En equipos, construyan la torre más alta con papel y cinta.' },
  { title: 'Nudo humano', how: 'Todos se toman de manos al azar y deben desenredarse sin soltarse.' },
  { title: 'Historia en cadena', how: 'Cada persona añade una frase para crear una historia de equipo.' },
  { title: 'Búsqueda de objetos', how: 'Encuentren objetos de una lista en el espacio de trabajo.' },
  { title: 'Debate divertido', how: 'Defiendan posturas absurdas (ej. piña en pizza) con argumentos.' },
  { title: 'Agradecimiento rápido', how: 'Cada uno agradece algo concreto a un compañero.' },
  { title: 'Reto de 5 minutos', how: 'Resuelvan un mini-reto creativo en equipo en 5 minutos.' },
];

export function TeamBuildingPack(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Kit de team building',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      TEAM_GAMES.forEach((g)=>{
        if(y>H-28){doc.addPage();y=22;}
        doc.setFillColor(240,245,255);doc.roundedRect(M,y-9,W-M*2,22,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(30,64,175);
        doc.text(g.title,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(70,70,70);
        doc.text(doc.splitTextToSize(g.how,W-M*2-16).slice(0,1),M+8,y+11);
        y+=26;
      });
      saveEditionPdf(doc, 'kit-team-building.pdf', edition);setNotice('Kit descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{TEAM_GAMES.length} actividades de integración para equipos.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
