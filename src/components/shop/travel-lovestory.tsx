'use client';
import { LocalRights } from './local-rights';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { addAlbumPhoto, selectLocalPhotos, shopPhotoTypes } from '@/lib/shop/personal-photos';
import { jsPDF } from 'jspdf';
import { COUNTRIES } from './flag-cards';

export function WorldTravelBook(){
  const edition = usePurchasedEdition();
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
      doc.addPage();
      doc.setTextColor(30,30,30);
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
      saveEditionPdf(doc, 'guia-viaje-mundo.pdf', edition);setNotice('Guía descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{COUNTRIES.length} países con bandera, capital y continente.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export function LoveStoryBook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  const [photos,setPhotos]=useState<File[]>([]);
  const [text,setText]=useState('');
  function onPhotos(files: FileList | null) {
    try { setPhotos(selectLocalPhotos(files, 20)); setNotice(''); }
    catch (error) { setPhotos([]); setNotice((error as Error).message); }
  }
  async function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(157,23,77);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Nuestra historia de amor',W/2,130,{align:'center'});
      if (photos.length || text.trim()) doc.addPage();
      doc.setTextColor(30,30,30);
      let y=22;
      if (text.trim()) {
        doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(50,50,50);
        for (const line of doc.splitTextToSize(text,W-M*2) as string[]) {
          if (y>H-23) { doc.addPage(); y=22; }
          doc.text(line,M,y);
          y+=6;
        }
        y+=8;
      }
      for (const photo of photos) {
        if (y+96>H-12) { doc.addPage(); y=22; }
        await addAlbumPhoto(doc,photo,M+4,y,85);
        y+=96;
      }
      saveEditionPdf(doc, 'historia-de-amor.pdf', edition);setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  const [consent,setConsent]=useState(false);
  return <div className="giftPanel">
    <label>Fotos (hasta 20)<input type="file" accept={shopPhotoTypes} multiple onChange={e=>onPhotos(e.target.files)}/></label>
    <label>Su historia<textarea rows={4} value={text} onChange={e=>setText(e.target.value.slice(0,2000))}/></label>
    <p className="giftHint">{photos.length} fotos cargadas.</p>
    <LocalRights onChange={setConsent}/>
    <button className="ctaButton" disabled={busy || !consent || (!photos.length && !text.trim())} onClick={dl}>{busy?'Generando…':freeAccess || edition ? 'Descargar libro PDF' : 'Descargar libro PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
    <p className="giftHint">Tus fotos se procesan solo en tu navegador; no se suben a ningún servidor.</p>
  </div>;
}
