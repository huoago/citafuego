'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

// Real animal encyclopedia data (public knowledge, verified basic facts).
export const ANIMALS: readonly { name: string; en: string; habitat: string; diet: string; fact: string }[] = [
  { name: 'Alpaca', en: 'Alpaca', habitat: 'Andes (Perú, Bolivia)', diet: 'Herbívoro', fact: 'Prima de la llama; su fibra es muy apreciada por su suavidad.' },
  { name: 'Llama', en: 'Llama', habitat: 'Andes', diet: 'Herbívoro', fact: 'Animal de carga domesticado por las culturas andinas.' },
  { name: 'Cóndor andino', en: 'Andean condor', habitat: 'Montañas de los Andes', diet: 'Carroñero', fact: 'Una de las aves voladoras más grandes del mundo.' },
  { name: 'Jaguar', en: 'Jaguar', habitat: 'Selvas de América', diet: 'Carnívoro', fact: 'El felino más grande de América.' },
  { name: 'Capibara', en: 'Capybara', habitat: 'Ríos y humedales', diet: 'Herbívoro', fact: 'El roedor más grande del mundo.' },
  { name: 'Tortuga marina', en: 'Sea turtle', habitat: 'Océanos', diet: 'Omnívoro', fact: 'Algunas especies recorren miles de kilómetros.' },
  { name: 'Pingüino', en: 'Penguin', habitat: 'Costas frías', diet: 'Piscívoro', fact: 'Ave marina que no vuela pero nada muy bien.' },
  { name: 'Abeja', en: 'Bee', habitat: 'Campos y colmenas', diet: 'Néctar y polen', fact: 'Polinizadora esencial para muchos cultivos.' },
  { name: 'Mariposa', en: 'Butterfly', habitat: 'Jardines y bosques', diet: 'Néctar', fact: 'Pasa por la metamorfosis de oruga a adulto.' },
  { name: 'Panda gigante', en: 'Giant panda', habitat: 'Bosques de bambú (China)', diet: 'Bambú', fact: 'Come bambú casi todo el día.' },
  { name: 'Colibrí', en: 'Hummingbird', habitat: 'América', diet: 'Néctar', fact: 'Puede batir sus alas más de 50 veces por segundo.' },
  { name: 'Delfín', en: 'Dolphin', habitat: 'Océanos', diet: 'Piscívoro', fact: 'Mamífero marino muy inteligente y social.' },
  { name: 'Ballena azul', en: 'Blue whale', habitat: 'Océanos', diet: 'Krill', fact: 'El animal más grande que ha existido.' },
  { name: 'Tiburón', en: 'Shark', habitat: 'Océanos', diet: 'Carnívoro', fact: 'Tiene un sentido del olfato muy desarrollado.' },
  { name: 'Pulpo', en: 'Octopus', habitat: 'Fondos marinos', diet: 'Carnívoro', fact: 'Tiene tres corazones y puede cambiar de color.' },
  { name: 'Caballito de mar', en: 'Seahorse', habitat: 'Aguas costeras', diet: 'Plancton', fact: 'El macho lleva los huevos en una bolsa.' },
  { name: 'Elefante', en: 'Elephant', habitat: 'Sabana y selva', diet: 'Herbívoro', fact: 'El mamífero terrestre más grande.' },
  { name: 'León', en: 'Lion', habitat: 'Sabana africana', diet: 'Carnívoro', fact: 'Vive en grupos llamados manadas.' },
  { name: 'Jirafa', en: 'Giraffe', habitat: 'Sabana africana', diet: 'Herbívoro', fact: 'El animal terrestre más alto.' },
  { name: 'Cebra', en: 'Zebra', habitat: 'Sabana africana', diet: 'Herbívoro', fact: 'Cada cebra tiene rayas únicas.' },
  { name: 'Canguro', en: 'Kangaroo', habitat: 'Australia', diet: 'Herbívoro', fact: 'Marsupial que avanza a saltos.' },
  { name: 'Koala', en: 'Koala', habitat: 'Eucaliptos (Australia)', diet: 'Hojas de eucalipto', fact: 'Duerme hasta 20 horas al día.' },
  { name: 'Oso polar', en: 'Polar bear', habitat: 'Ártico', diet: 'Carnívoro', fact: 'Excelente nadador en aguas heladas.' },
  { name: 'Tigre', en: 'Tiger', habitat: 'Selvas de Asia', diet: 'Carnívoro', fact: 'El felino más grande del mundo.' },
  { name: 'Lobo', en: 'Wolf', habitat: 'Bosques y tundra', diet: 'Carnívoro', fact: 'Vive y caza en manada.' },
  { name: 'Zorro', en: 'Fox', habitat: 'Bosques y campos', diet: 'Omnívoro', fact: 'Muy adaptable a distintos ambientes.' },
  { name: 'Búho', en: 'Owl', habitat: 'Bosques y campos', diet: 'Carnívoro', fact: 'Ave nocturna con visión y oído excelentes.' },
  { name: 'Águila', en: 'Eagle', habitat: 'Montañas y acantilados', diet: 'Carnívoro', fact: 'Ave rapaz con vista muy aguda.' },
  { name: 'Camaleón', en: 'Chameleon', habitat: 'Selvas y desiertos', diet: 'Insectívoro', fact: 'Cambia de color para comunicarse y camuflarse.' },
  { name: 'Perezoso', en: 'Sloth', habitat: 'Selvas de América', diet: 'Herbívoro', fact: 'Se mueve muy lento y cuelga de los árboles.' },
];

export function AnimalBook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,M=20,H=297;
      doc.setFillColor(22,101,52);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Enciclopedia de animales',W/2,80,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text(`${ANIMALS.length} animales · Datos verificados · CitaFuego Shop`,W/2,94,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=25;
      ANIMALS.forEach((a)=>{
        if(y>H-42){doc.addPage();y=25;}
        doc.setFillColor(240,253,244);doc.roundedRect(M,y-10,W-M*2,36,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(22,101,52);
        doc.text(a.name,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(70,70,70);
        doc.text(`${a.en} · ${a.habitat} · ${a.diet}`,M+8,y+12);
        doc.setFontSize(10);doc.setTextColor(50,50,50);
        doc.text(doc.splitTextToSize(a.fact,W-M*2-16).slice(0,1),M+8,y+20);
        y+=42;
      });
      saveEditionPdf(doc, 'enciclopedia-animales.pdf', edition);
      setNotice('Enciclopedia descargada (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{ANIMALS.length} animales con datos básicos verificados. Descarga la enciclopedia en PDF.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
