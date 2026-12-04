'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { COUNTRIES } from './flag-cards';

export function WorldTravelBook(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(8,90,140);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Guía de viaje por el mundo',W/2,130,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text(`${COUNTRIES.length} países · Cultura y datos básicos · CitaFuego Shop`,W/2,145,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      COUNTRIES.forEach((c)=>{
        if(y>H-20){doc.addPage();y=22;}
        doc.setFillColor(236,246,252);doc.roundedRect(M,y-8,W-M*2,16,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(20);
        doc.text(c.flag,M+6,y+4);
        doc.setFontSize(13);doc.setTextColor(8,90,140);
        doc.text(c.name,M+22,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(80,80,80);
        doc.text(`${c.capital} · ${c.continent}`,M+22,y+9);
        y+=20;
      });
      doc.save('guia-viaje-mundo.pdf');setNotice('Guía descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{COUNTRIES.length} países con bandera, capital y continente.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export function LoveStoryBook(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<string[]>([]);
  const [text,setText]=useState('');
  function onPhotos(files:FileList){
    const arr:string[]=[];
    Array.from(files).slice(0,20).forEach(f=>{const r=new FileReader();r.onload=()=>setPhotos(p=>[...p,String(r.result)]);r.readAsDataURL(f);});
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(157,23,77);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Nuestra historia de amor',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      if(text){doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(50,50,50);doc.text(doc.splitTextToSize(text,W-M*2).slice(0,20),M,y);y+=doc.splitTextToSize(text,W-M*2).slice(0,20).length*7+10;}
      for(const p of photos){
        const img=new Image();img.src=p;
        await new Promise<void>((res,rej)=>{img.onload=()=>res();img.onerror=()=>rej(new Error('img'));});
        const ih=90;const iw=Math.min(W-M*2,img.width*(ih/img.height));
        if(y+ih+10>H-15){doc.addPage();y=22;}
        doc.setDrawColor(220,220,220);doc.roundedRect(M,y-4,iw+8,ih+8,3,3);
        doc.addImage(p,'JPEG',M+4,y,iw,ih);
        y+=ih+14;
      }
      doc.save('historia-de-amor.pdf');setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <label>Fotos (hasta 20)<input type="file" accept="image/*" multiple onChange={e=>{if(e.target.files)onPhotos(e.target.files);}}/></label>
    <label>Su historia<textarea rows={4} value={text} onChange={e=>setText(e.target.value.slice(0,2000))}/></label>
    <p className="giftHint">{photos.length} fotos cargadas.</p>
    <button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar libro PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador; no se suben a ningún servidor.</p>
  </div>;
}
