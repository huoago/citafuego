'use client';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { canvasBlob } from '@/lib/gifts/artwork';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'] as const;
const DIAS = ['L','M','X','J','V','S','D'] as const;

export function DigitalPlanner({ calendar = false }: { calendar?: boolean } = {}){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [year,setYear]=useState(new Date().getFullYear());
  const [title,setTitle]=useState('');
  const [photo,setPhoto]=useState<File|null>(null);
  async function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      // cover
      doc.setFillColor(91,33,182);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(26);
      if (!Number.isInteger(year) || year < 2024 || year > 2035) throw new Error('Elige un año entre 2024 y 2035.');
      const titleText = (calendar ? title.trim() : '') || (calendar ? 'Mi calendario' : 'Agenda');
      doc.text(doc.splitTextToSize(titleText + ' ' + year, 166),W/2,photo ? 72 : 120,{align:'center'});
      doc.setFontSize(12);doc.setFont('helvetica','normal');
      if (calendar && photo) {
        if (!['image/jpeg','image/png','image/webp'].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
          throw new Error('Usa una foto JPG, PNG o WebP de hasta 5 MB.');
        }
        const bitmap = await createImageBitmap(photo, { resizeWidth: 1280 });
        try {
          const cover = document.createElement('canvas');
          cover.width = bitmap.width; cover.height = bitmap.height;
          const context = cover.getContext('2d');
          if (!context) throw new Error('No se pudo preparar la foto.');
          context.drawImage(bitmap,0,0);
          const scale = Math.min(170 / cover.width, 116 / cover.height);
          const jpeg = new Uint8Array(await (await canvasBlob(cover, 'image/jpeg')).arrayBuffer());
          doc.addImage(jpeg,'JPEG',(W-cover.width*scale)/2,130,cover.width*scale,cover.height*scale);
        } finally { bitmap.close(); }
      } else {
        doc.text('12 meses · CitaFuego Shop',W/2,158,{align:'center'});
      }
      // 12 month grids (2 per page)
      let pageOpen=true;
      for(let m=0;m<12;m++){
        if(pageOpen){doc.addPage();pageOpen=false;}else{pageOpen=true;}
        const col = m%2===0;
        const x = col?M:W/2+5;
        const y0 = 20;
        doc.setFont('helvetica','bold');doc.setFontSize(16);doc.setTextColor(91,33,182);
        doc.text(MESES[m],x,y0);
        doc.setFontSize(8);doc.setTextColor(60,60,60);
        DIAS.forEach((d,i)=>doc.text(d,x+6+i*10,y0+8,{align:'center'}));
        const first=new Date(year,m,1);
        let dow=(first.getDay()+6)%7; // Monday=0
        const days=new Date(year,m+1,0).getDate();
        let row=1;
        for(let d=1;d<=days;d++){
          const cx=x+6+dow*10, cy=y0+12+row*10;
          doc.setDrawColor(220,220,220);doc.setLineWidth(0.2);
          doc.rect(x+1+dow*10,y0+10+row*10,10,10);
          doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(30,30,30);
          doc.text(String(d),cx+5,cy+4,{align:'center'});
          dow++;
          if(dow>6){dow=0;row++;}
        }
      }
      if (!calendar) {
        doc.addPage();
        doc.setFontSize(19);
        doc.text('Planificador semanal',M,23);
        doc.setFontSize(10);
        doc.text('Semana del __________________ al __________________',M,33);
        DIAS.forEach((day, index) => {
          const y = 46 + index * 31;
          doc.roundedRect(M,y,W-M*2,27,2,2);
          doc.text(day,M+5,y+8);
          doc.line(M+17,y+11,W-M-6,y+11);
          doc.line(M+17,y+20,W-M-6,y+20);
        });
      }
      saveEditionPdf(doc, `${calendar ? 'calendario' : 'agenda'}-${year}.pdf`, edition);
      setNotice('Agenda descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Año<input type="number" value={year} onChange={e=>setYear(Number(e.target.value))} min={2024} max={2035}/></label>
    {calendar && <>
      <label>Título del calendario<input value={title} maxLength={48} onChange={(event)=>setTitle(event.target.value)}/></label>
      <label>Foto de portada opcional<input type="file" accept="image/jpeg,image/png,image/webp"
        onChange={(event)=>setPhoto(event.target.files?.[0] ?? null)}/></label>
    </>}
    <p>{calendar ? 'Calendario de 12 meses con portada personalizada.' : 'Agenda de 12 meses y planificador semanal reutilizable.'}</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':calendar ? 'Descargar calendario PDF' : edition ? 'Descargar agenda PDF' : 'Descargar agenda PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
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
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
