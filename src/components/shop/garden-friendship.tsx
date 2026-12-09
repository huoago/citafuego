'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

const CROPS: readonly { name: string; en: string; season: string; water: string; harvest: string }[] = [
  { name: 'Lechuga', en: 'Lettuce', season: 'Todo el año (clima templado)', water: 'Frecuente', harvest: '30-60 días' },
  { name: 'Zanahoria', en: 'Carrot', season: 'Primavera/otoño', water: 'Moderado', harvest: '70-80 días' },
  { name: 'Tomate', en: 'Tomato', season: 'Primavera/verano', water: 'Regular', harvest: '80-100 días' },
  { name: 'Papa', en: 'Potato', season: 'Otoño (sierra)', water: 'Moderado', harvest: '90-120 días' },
  { name: 'Culantro', en: 'Cilantro', season: 'Todo el año', water: 'Frecuente', harvest: '30-45 días' },
  { name: 'Albahaca', en: 'Basil', season: 'Primavera/verano', water: 'Regular', harvest: '40-60 días' },
  { name: 'Ají', en: 'Chili pepper', season: 'Primavera/verano', water: 'Moderado', harvest: '80-100 días' },
  { name: 'Cebolla', en: 'Onion', season: 'Otoño/invierno', water: 'Moderado', harvest: '100-120 días' },
  { name: 'Pepino', en: 'Cucumber', season: 'Primavera/verano', water: 'Abundante', harvest: '50-70 días' },
  { name: 'Calabaza', en: 'Pumpkin', season: 'Primavera/verano', water: 'Regular', harvest: '90-120 días' },
  { name: 'Fresa', en: 'Strawberry', season: 'Clima fresco', water: 'Regular', harvest: '60-90 días' },
  { name: 'Espinaca', en: 'Spinach', season: 'Clima fresco', water: 'Frecuente', harvest: '40-50 días' },
];

export function GardenPlanner(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(22,101,52);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Planificador de huerto urbano',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      CROPS.forEach((c)=>{
        if(y>H-30){doc.addPage();y=22;}
        doc.setFillColor(240,253,244);doc.roundedRect(M,y-9,W-M*2,26,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(22,101,52);
        doc.text(c.name,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(70,70,70);
        doc.text(`${c.en} · Temporada: ${c.season}`,M+8,y+11);
        doc.text(`Riego: ${c.water} · Cosecha: ${c.harvest}`,M+8,y+18);
        y+=30;
      });
      saveEditionPdf(doc, 'planificador-huerto.pdf', edition);
      setNotice('Planificador descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{CROPS.length} cultivos con temporada, riego y cosecha (datos generales).</p><button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export const FRIENDSHIP_PROMPTS: readonly string[] = [
  '¿Cómo se conocieron?', 'Su mejor recuerdo juntos', 'Una anécdota graciosa', 'Lo que más admiras de tu amigo/a',
  'Una aventura que vivieron', 'Un momento difícil que superaron', 'Su tradición o plan favorito', 'Una canción que los representa',
  'Un lugar que les gusta visitar', 'Lo que aprendiste de esa amistad', 'Un sueño que comparten', 'Una foto favorita juntos',
  'Cómo celebran los logros', 'Un apodo o chiste interno', 'Lo que más extrañas cuando no se ven', 'Una promesa que se hicieron',
  'Su comida favorita para compartir', 'Un viaje pendiente juntos', 'Cómo se apoyan mutuamente', 'Un consejo que te dio',
  'Su película o serie favorita', 'Una meta que tienen en común', 'Lo que los hace reír siempre', 'Un recuerdo de la escuela o trabajo',
  'Cómo ha cambiado su amistad', 'Un regalo significativo', 'Su frase o lema', 'Lo que te gustaría decirle hoy',
  'Un momento de orgullo por esa amistad', 'Lo que deseas para el futuro de su amistad',
];

export function FriendshipBook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(124,58,237);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Libro de amistad',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      FRIENDSHIP_PROMPTS.forEach((p,i)=>{
        if(y>H-24){doc.addPage();y=22;}
        doc.setFillColor(243,232,255);doc.roundedRect(M,y-9,W-M*2,20,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(91,33,182);
        doc.text(`${i+1}. ${p}`,M+8,y+2);
        y+=24;
      });
      saveEditionPdf(doc, 'libro-de-amistad.pdf', edition);
      setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{FRIENDSHIP_PROMPTS.length} preguntas para escribir recuerdos de amistad.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
