'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

// Real country data: flag emoji, name (es), capital, continent. Public knowledge.
export const COUNTRIES: readonly { flag: string; name: string; capital: string; continent: string }[] = [
  { flag: '🇵🇪', name: 'Perú', capital: 'Lima', continent: 'América del Sur' },
  { flag: '🇲🇽', name: 'México', capital: 'Ciudad de México', continent: 'América del Norte' },
  { flag: '🇨🇴', name: 'Colombia', capital: 'Bogotá', continent: 'América del Sur' },
  { flag: '🇦🇷', name: 'Argentina', capital: 'Buenos Aires', continent: 'América del Sur' },
  { flag: '🇨🇱', name: 'Chile', capital: 'Santiago', continent: 'América del Sur' },
  { flag: '🇧🇷', name: 'Brasil', capital: 'Brasilia', continent: 'América del Sur' },
  { flag: '🇺🇸', name: 'Estados Unidos', capital: 'Washington D. C.', continent: 'América del Norte' },
  { flag: '🇨🇦', name: 'Canadá', capital: 'Ottawa', continent: 'América del Norte' },
  { flag: '🇪🇸', name: 'España', capital: 'Madrid', continent: 'Europa' },
  { flag: '🇫🇷', name: 'Francia', capital: 'París', continent: 'Europa' },
  { flag: '🇮🇹', name: 'Italia', capital: 'Roma', continent: 'Europa' },
  { flag: '🇩🇪', name: 'Alemania', capital: 'Berlín', continent: 'Europa' },
  { flag: '🇬🇧', name: 'Reino Unido', capital: 'Londres', continent: 'Europa' },
  { flag: '🇵🇹', name: 'Portugal', capital: 'Lisboa', continent: 'Europa' },
  { flag: '🇳🇱', name: 'Países Bajos', capital: 'Ámsterdam', continent: 'Europa' },
  { flag: '🇨🇳', name: 'China', capital: 'Pekín', continent: 'Asia' },
  { flag: '🇯🇵', name: 'Japón', capital: 'Tokio', continent: 'Asia' },
  { flag: '🇰🇷', name: 'Corea del Sur', capital: 'Seúl', continent: 'Asia' },
  { flag: '🇮🇳', name: 'India', capital: 'Nueva Delhi', continent: 'Asia' },
  { flag: '🇪🇬', name: 'Egipto', capital: 'El Cairo', continent: 'África' },
  { flag: '🇿🇦', name: 'Sudáfrica', capital: 'Pretoria', continent: 'África' },
  { flag: '🇳🇬', name: 'Nigeria', capital: 'Abuya', continent: 'África' },
  { flag: '🇦🇺', name: 'Australia', capital: 'Canberra', continent: 'Oceanía' },
  { flag: '🇳🇿', name: 'Nueva Zelanda', capital: 'Wellington', continent: 'Oceanía' },
  { flag: '🇪🇨', name: 'Ecuador', capital: 'Quito', continent: 'América del Sur' },
  { flag: '🇻🇪', name: 'Venezuela', capital: 'Caracas', continent: 'América del Sur' },
  { flag: '🇧🇴', name: 'Bolivia', capital: 'Sucre', continent: 'América del Sur' },
  { flag: '🇵🇾', name: 'Paraguay', capital: 'Asunción', continent: 'América del Sur' },
  { flag: '🇺🇾', name: 'Uruguay', capital: 'Montevideo', continent: 'América del Sur' },
  { flag: '🇨🇷', name: 'Costa Rica', capital: 'San José', continent: 'América Central' },
  { flag: '🇵🇦', name: 'Panamá', capital: 'Ciudad de Panamá', continent: 'América Central' },
  { flag: '🇨🇺', name: 'Cuba', capital: 'La Habana', continent: 'Caribe' },
  { flag: '🇷🇺', name: 'Rusia', capital: 'Moscú', continent: 'Europa/Asia' },
  { flag: '🇹🇷', name: 'Turquía', capital: 'Ankara', continent: 'Europa/Asia' },
  { flag: '🇬🇷', name: 'Grecia', capital: 'Atenas', continent: 'Europa' },
  { flag: '🇸🇪', name: 'Suecia', capital: 'Estocolmo', continent: 'Europa' },
  { flag: '🇳🇴', name: 'Noruega', capital: 'Oslo', continent: 'Europa' },
  { flag: '🇨🇭', name: 'Suiza', capital: 'Berna', continent: 'Europa' },
  { flag: '🇹🇭', name: 'Tailandia', capital: 'Bangkok', continent: 'Asia' },
  { flag: '🇻🇳', name: 'Vietnam', capital: 'Hanói', continent: 'Asia' },
  { flag: '🇮🇩', name: 'Indonesia', capital: 'Yakarta', continent: 'Asia' },
  { flag: '🇸🇦', name: 'Arabia Saudita', capital: 'Riad', continent: 'Asia' },
  { flag: '🇦🇪', name: 'Emiratos Árabes Unidos', capital: 'Abu Dabi', continent: 'Asia' },
  { flag: '🇰🇪', name: 'Kenia', capital: 'Nairobi', continent: 'África' },
  { flag: '🇲🇦', name: 'Marruecos', capital: 'Rabat', continent: 'África' },
  { flag: '🇮🇸', name: 'Islandia', capital: 'Reikiavik', continent: 'Europa' },
  { flag: '🇮🇪', name: 'Irlanda', capital: 'Dublín', continent: 'Europa' },
  { flag: '🇵🇭', name: 'Filipinas', capital: 'Manila', continent: 'Asia' },
  { flag: '🇲🇾', name: 'Malasia', capital: 'Kuala Lumpur', continent: 'Asia' },
  { flag: '🇸🇬', name: 'Singapur', capital: 'Singapur', continent: 'Asia' },
];

export function FlagCapitalCards(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  async function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,M=20,H=297;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Banderas y capitales del mundo',W/2,80,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text(`${COUNTRIES.length} países · Tarjetas de aprendizaje · CitaFuego Shop`,W/2,94,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=25;
      await document.fonts.ready;
      const flag = document.createElement('canvas');
      flag.width = 110; flag.height = 82;
      const context = flag.getContext('2d');
      if (!context) throw new Error('No se pudieron dibujar las banderas.');
      context.font = '65px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (const c of COUNTRIES) {
        if(y>H-30){doc.addPage();y=25;}
        doc.setDrawColor(200,200,200);doc.setLineWidth(0.3);
        doc.roundedRect(M,y-10,W-M*2,28,3,3);
        context.clearRect(0,0,flag.width,flag.height);
        context.fillText(c.flag,55,42,109);
        doc.addImage(flag.toDataURL(),'PNG',M+4,y-4,18,14);
        doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(20,20,20);
        doc.text(c.name,M+22,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(80,80,80);
        doc.text(`${c.capital} · ${c.continent}`,M+22,y+10);
        y+=32;
      }
      saveEditionPdf(doc, 'banderas-y-capitales.pdf', edition);
      setNotice('Tarjetas descargadas (PDF imprimible).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{COUNTRIES.length} países con bandera, capital y continente. Descarga las tarjetas imprimibles.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar tarjetas PDF' : 'Descargar tarjetas PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
