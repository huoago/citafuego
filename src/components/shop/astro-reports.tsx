'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { zodiacFromDate, lifePathNumber, nameNumber, chineseZodiac } from '@/lib/tools/engine';
import { zodiacCompatibility, chineseZodiacCompatibility, ZODIAC_NAMES, CHINESE_ZODIAC_NAMES } from '@/lib/astro/compatibility';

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

function reportPdf(): jsPDF { return new jsPDF({ unit: 'mm', format: 'a4' }); }
function cover(doc: jsPDF, title: string, fill: [number, number, number]) {
  const W = 210, H = 297;
  doc.setFillColor(fill[0], fill[1], fill[2]); doc.rect(0, 0, W, H, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(title, W / 2, 130, { align: 'center' });
  doc.setFontSize(11); doc.setFont('helvetica', 'normal');
  doc.text('CitaFuego Astro · Entretenimiento y autorreflexión', W / 2, 145, { align: 'center' });
  doc.addPage(); doc.setTextColor(30, 30, 30);
}

export function NumerologyReport(){
  const [birth,setBirth]=useState(''); const [name,setName]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const d=new Date(birth+'T00:00:00');
      if(Number.isNaN(d.getTime())){setNotice('Fecha no válida.');setBusy(false);return;}
      const lp=lifePathNumber(d); const nn=name.trim()?nameNumber(name):null;
      const doc=reportPdf(); cover(doc,'Informe de numerología',[180,83,9]);
      const M=20; let y=30;
      doc.setFont('helvetica','bold');doc.setFontSize(18);doc.setTextColor(180,83,9);
      doc.text(`Número de vida: ${lp}${lp===11||lp===22?' (maestro)':''}`,M,y);y+=12;
      doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(60,60,60);
      if(nn!=null){doc.text(`Número del nombre: ${nn}${nn===11||nn===22?' (maestro)':''}`,M,y);y+=10;}
      doc.text('Regla tradicional: suma de los dígitos de la fecha de nacimiento reducida a 1-9 (maestros 11/22/33).',M,y);y+=12;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Entretenimiento cultural; no es una medición psicológica.',M,y);
      doc.save('informe-numerologia.pdf');setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Fecha de nacimiento<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label>
    <label>Nombre (opcional)<input value={name} onChange={e=>setName(e.target.value)}/></label>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar informe PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}

export function CoupleReport(){
  const [a,setA]=useState(''); const [b,setB]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      if(!a||!b){setNotice('Elige ambos signos.');setBusy(false);return;}
      const wz=zodiacCompatibility(a,b);
      const doc=reportPdf(); cover(doc,'Informe de compatibilidad de pareja',[157,23,77]);
      const M=20; let y=30;
      doc.setFont('helvetica','bold');doc.setFontSize(16);doc.setTextColor(157,23,77);
      doc.text(`${a} y ${b}`,M,y);y+=10;
      doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(60,60,60);
      doc.text(`Compatibilidad occidental: ${wz.score}/100 — ${wz.text}`,M,y);y+=12;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Compatibilidad tradicional por elementos. Entretenimiento, no medición psicológica.',M,y);
      doc.save('informe-pareja.pdf');setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <div className="giftRow2">
      <label>Signo 1<select value={a} onChange={e=>setA(e.target.value)}><option value="">…</option>{ZODIAC_NAMES.map(z=><option key={z}>{z}</option>)}</select></label>
      <label>Signo 2<select value={b} onChange={e=>setB(e.target.value)}><option value="">…</option>{ZODIAC_NAMES.map(z=><option key={z}>{z}</option>)}</select></label>
    </div>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar informe PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}

export function ChineseZodiacReport(){
  const [year,setYear]=useState('');
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const y=Number(year);
      if(!y||y<1900||y>2100){setNotice('Año entre 1900 y 2100.');setBusy(false);return;}
      const doc=reportPdf(); cover(doc,'Informe de horóscopo chino',[180,83,9]);
      const M=20; let yy=30;
      doc.setFont('helvetica','bold');doc.setFontSize(18);doc.setTextColor(180,83,9);
      doc.text(`${y}: ${chineseZodiac(y)}`,M,yy);yy+=12;
      doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(60,60,60);
      doc.text('El límite exacto entre años es el Año Nuevo Lunar (aprox. enero/febrero).',M,yy);yy+=12;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Cultura tradicional; entretenimiento, no predicción.',M,yy);
      doc.save('informe-horoscopo-chino.pdf');setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Año de nacimiento<input type="number" value={year} onChange={e=>setYear(e.target.value)} placeholder="1990"/></label>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar informe PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
