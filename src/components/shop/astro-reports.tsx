'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { zodiacFromDate, lifePathNumber, nameNumber } from '@/lib/tools/engine';

const YEAR_THEMES: Record<string, string> = {
  Aries: 'Liderar con calma y acción', Tauro: 'Estabilidad con nuevos sabores', 'Géminis': 'Comunicar para conectar',
  'Cáncer': 'Cuidar y cuidarte', Leo: 'Brillar sin apagar a otros', Virgo: 'Orden con flexibilidad',
  Libra: 'Equilibrio entre dar y recibir', Escorpio: 'Transformación consciente', Sagitario: 'Expansión con rumbo',
  Capricornio: 'Cimientos sólidos y ambición sana', Acuario: 'Ideas que se vuelven realidad', Piscis: 'Intuición con acción',
};

export function AstroYearReport(){
  const [birth,setBirth]=useState(''); const [name,setName]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const d=new Date(birth+'T00:00:00');
      if(Number.isNaN(d.getTime())){setNotice('Ingresa una fecha válida.');setBusy(false);return;}
      const z=zodiacFromDate(d.getMonth()+1,d.getDate());
      const lp=lifePathNumber(d);
      const nn=name.trim()?nameNumber(name):null;
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,M=20,H=297;
      doc.setFillColor(76,29,149);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(24);
      doc.text('Informe astrológico anual',W/2,80,{align:'center'});
      doc.setFontSize(12);doc.setFont('helvetica','normal');
      doc.text(`CitaFuego Astro · Entretenimiento y autorreflexión`,W/2,95,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=30;
      doc.setFont('helvetica','bold');doc.setFontSize(18);doc.setTextColor(76,29,149);
      doc.text(`${z.emoji} ${z.name}`,M,y);y+=10;
      doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(60,60,60);
      doc.text(`Elemento: ${z.element} · Tema anual: ${YEAR_THEMES[z.name]}`,M,y);y+=12;
      doc.text(`Número de vida: ${lp}${lp===11||lp===22?' (número maestro)':''}${nn!=null?` · Número del nombre: ${nn}`:''}`,M,y);y+=12;
      doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(76,29,149);
      doc.text('Reflexión personal',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(50,50,50);
      const qs=['¿Qué meta pequeña puedes empezar hoy?','¿Qué hábito quieres construir este año?','¿A quién quieres agradecer o reconectar?','¿Qué quieres soltar para avanzar?'];
      qs.forEach((q)=>{ doc.text(`• ${q}`,M+4,y);y+=7; });
      y+=8;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Este informe es entretenimiento cultural, no predicción científica ni asesoría.',M,y);
      doc.save(`informe-${z.name}-2027.pdf`);
      setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Fecha de nacimiento<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label>
    <label>Nombre (opcional)<input value={name} onChange={e=>setName(e.target.value)} placeholder="Ana"/></label>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':'Descargar informe PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Cálculo real de signo + numerología + reflexión. Entretenimiento, no predicción.</p>
  </div>;
}
