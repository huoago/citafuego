'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { BAGUA_XIAN_TIAN, BAGUA_HOU_TIAN, WU_XING_ES, WU_XING_ZH, WU_XING_SHENG, WU_XING_KE, YIN_YANG } from '@/lib/astro/wuxing';

export function IChingHandbook(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=20;
      doc.setFillColor(91,33,182);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Manual de los 64 hexagramas',W/2,130,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text('Cultura tradicional del I Ching · CitaFuego Shop',W/2,145,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=25;
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(91,33,182);
      doc.text('Yin y Yang (阴阳)',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
      doc.text(`Yin: ${YIN_YANG.yin.traits}`,M,y);y+=6;
      doc.text(`Yang: ${YIN_YANG.yang.traits}`,M,y);y+=10;
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(91,33,182);
      doc.text('Cinco elementos (五行)',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
      doc.text(`Generativo (相生): ${WU_XING_SHENG.map(([a,b])=>`${a}→${b}`).join(' · ')}`,M,y);y+=6;
      doc.text(`Control (相克): ${WU_XING_KE.map(([a,b])=>`${a}→${b}`).join(' · ')}`,M,y);y+=6;
      doc.text(`Elementos: ${WU_XING_ES.map((x,i)=>`${WU_XING_ZH[i]} ${x}`).join(' · ')}`,M,y);y+=12;
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(91,33,182);
      doc.text('Bagua del Cielo Anterior (先天八卦)',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
      BAGUA_XIAN_TIAN.forEach(t=>{ if(y>H-16){doc.addPage();y=25;} doc.text(`${t.symbol} ${t.name} ${t.zh} · ${t.nature} · ${t.element}`,M,y);y+=7; });
      y+=6;
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(91,33,182);
      doc.text('Bagua del Cielo Posterior (后天八卦)',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
      BAGUA_HOU_TIAN.forEach(t=>{ if(y>H-16){doc.addPage();y=25;} doc.text(`${t.symbol} ${t.name} ${t.zh} · ${t.direction}`,M,y);y+=7; });
      y+=8;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Contenido cultural tradicional (dominio público). Entretenimiento y reflexión, no predicción.',M,y);
      doc.save('manual-iching.pdf');setNotice('Manual descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>Manual cultural: Yin/Yang, 五行, 先天/后天八卦.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}

export function FengShuiReport(){
  const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  function dl(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,H=297,M=20;
      doc.setFillColor(8,90,140);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);
      doc.text('Informe de Feng Shui del hogar',W/2,130,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text('Cultura tradicional · CitaFuego Shop',W/2,145,{align:'center'});
      doc.addPage();doc.setTextColor(30,30,30);
      let y=25;
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(8,90,140);
      doc.text('Orientaciones y Bagua',M,y);y+=8;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
      BAGUA_HOU_TIAN.forEach(t=>{ if(y>H-16){doc.addPage();y=25;} doc.text(`${t.symbol} ${t.name} ${t.zh} · ${t.nature} · dirección ${t.direction}`,M,y);y+=7; });
      y+=8;
      doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(8,90,140);
      doc.text('Nota importante',M,y);y+=7;
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(80,80,80);
      doc.text('El Feng Shui es una práctica cultural tradicional; no sustituye normas de construcción,',M,y);y+=6;
      doc.text('seguridad eléctrica, gas, ventilación ni diseño estructural. Ante dudas técnicas,',M,y);y+=6;
      doc.text('consulta a un profesional habilitado.',M,y);y+=10;
      doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(120,120,120);
      doc.text('Entretenimiento y cultura, no asesoría de ingeniería.',M,y);
      doc.save('informe-feng-shui.pdf');setNotice('Informe descargado (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}finally{setBusy(false);}
  }
  return <div className="giftPanel"><p>Orientaciones, Bagua del Cielo Posterior y notas de seguridad.</p><button className="ctaButton" disabled={busy} onClick={dl}>{busy?'Generando…':'Descargar PDF (muestra)'}</button>{notice?<p className="giftHint">{notice}</p>:null}</div>;
}
