'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export const FAMILY_GAMES: readonly { title: string; how: string }[] = [
  { title: 'Veo veo', how: 'Un jugador dice "veo veo" y los demás adivinan el objeto por pistas.' },
  { title: 'Simon dice', how: 'Un líder da órdenes con "Simón dice…"; los demás solo obedecen si empieza así.' },
  { title: 'Memoria de objetos', how: 'Muestren 8 objetos, cúbranlos y recuerden todos.' },
  { title: 'Adivina el animal', how: 'Imiten sonidos o gestos de animales y adivinen.' },
  { title: 'Búsqueda del tesoro en casa', how: 'Escondan pistas que lleven a un premio final.' },
  { title: 'Palabras encadenadas', how: 'Cada uno dice una palabra que empiece con la última letra de la anterior.' },
  { title: 'Dibujo a ciegas', how: 'Dibujen un objeto con los ojos cerrados y adivinen qué es.' },
  { title: 'Cuento colectivo', how: 'Cada persona añade una frase a una historia en cadena.' },
  { title: '¿Qué hay en la bolsa?', how: 'Adivinen por el tacto objetos escondidos en una bolsa.' },
  { title: 'Estaciones de baile', how: 'Bailen y cuando pare la música queden como estatuas.' },
];

export function FamilyGamePack(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(22,101,52);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Juegos familiares',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      FAMILY_GAMES.forEach((g)=>{
        if(y>H-30){doc.addPage();y=22;}
        doc.setFillColor(240,253,244);doc.roundedRect(M,y-9,W-M*2,24,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(22,101,52);
        doc.text(g.title,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(70,70,70);
        doc.text(doc.splitTextToSize(g.how,W-M*2-16).slice(0,1),M+8,y+11);
        y+=28;
      });
      saveEditionPdf(doc, 'pack-juegos-familiares.pdf', edition);
      setNotice('Pack descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{FAMILY_GAMES.length} juegos familiares sencillos y sin materiales.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export const BABY_MILESTONES: readonly string[] = [
  'Primer día en casa', 'Primera sonrisa', 'Primera palabra', 'Primeros pasos', 'Primer diente',
  'Primera comida sólida', 'Primer cumpleaños', 'Primera vez que se sienta solo', 'Primera vez que gatea',
  'Primer baño', 'Primera foto familiar', 'Primera visita de los abuelos', 'Primera noche completa durmiendo',
  'Primer juguete favorito', 'Primer viaje', 'Primer abrazo consciente', 'Primera canción que le gusta',
  'Primera palabra en otro idioma', 'Primer dibujo', 'Primer disfraz', 'Primer día de guardería',
  'Primer paseo al parque', 'Primera vez que dice tu nombre', 'Primer amigo', 'Primer libro favorito',
  'Primera risa a carcajadas', 'Primera fiesta', 'Primer cumpleaños con velas', 'Primera meta pequeña lograda',
  'Un recuerdo que quieres guardar para siempre',
];

export function BabyBook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=15;
      doc.setFillColor(30,64,175);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Libro de crecimiento del bebé',W/2,130,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=22;
      BABY_MILESTONES.forEach((m,i)=>{
        if(y>H-24){doc.addPage();y=22;}
        doc.setFillColor(240,245,255);doc.roundedRect(M,y-9,W-M*2,20,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(30,64,175);
        doc.text(`${i+1}. ${m}`,M+8,y+2);
        y+=24;
      });
      saveEditionPdf(doc, 'libro-crecimiento-bebe.pdf', edition);
      setNotice('Libro descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>{BABY_MILESTONES.length} hitos para registrar el crecimiento del bebé.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
