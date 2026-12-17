'use client';

import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { SiteText } from '@/components/site-language';

type Kind = 'friends' | 'team';
const themes = {
  friends: {title:'Libro de amistad',ink:'#503559',paper:'#fae5ea',accent:'#bf5960',file:'libro-de-amistad.pdf'},
  team: {title:'Álbum de despedida',ink:'#154644',paper:'#f3edda',accent:'#be592b',file:'album-despedida.pdf'},
};

function book(kind:Kind, name:string, questions:readonly string[], entries:string[]) {
  const theme=themes[kind];
  const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
  doc.setFillColor(theme.paper).rect(0,0,210,297,'F');
  doc.setDrawColor(theme.ink).setLineWidth(.4).rect(11,11,188,275);
  doc.setFillColor(theme.accent);
  if(kind==='friends') {
    for(const sign of [-1,1]){
      doc.circle(105+sign*11,82,14,'F');
      doc.triangle(105+sign*24,87,105,113,105-sign*9,82,'F');
    }
  } else {
    doc.triangle(69,87,141,62,117,106,'F');
    doc.setDrawColor(theme.paper).setLineWidth(1).line(141,62,95,95);
    doc.setDrawColor(theme.ink).setLineDashPattern([2,2],0).line(54,111,88,99).setLineDashPattern([],0);
  }
  doc.setTextColor(theme.ink).setFont('times','bold').setFontSize(32);
  doc.text(theme.title,105,142,{align:'center'});
  doc.setFont('times','italic').setFontSize(22);
  doc.text(doc.splitTextToSize(name.trim(),157),105,163,{align:'center'});
  doc.setFont('helvetica','normal').setFontSize(10).text('C I T A F U E G O',105,268,{align:'center'});
  const total=entries.filter(v=>v.trim()).length;
  let y=280;
  for (const [i,q] of questions.entries()) {
    if(total&&!entries[i].trim()) continue;
    doc.setFont('times','normal').setFontSize(14);
    const lines=doc.splitTextToSize(entries[i].trim().replace(/\s+/g,' '),157) as string[];
    const height=Math.max(51,30+7*lines.length);
    if(y+height>275){
      doc.addPage();
      doc.setFont('helvetica','normal').setFontSize(10).setTextColor(theme.accent);
      doc.text(theme.title,19,18);
      doc.text(String(doc.getNumberOfPages()-1).padStart(2,'0'),191,18,{align:'right'});
      y=28;
    }
    doc.setFillColor(theme.paper).roundedRect(18,y,174,height-5,3,3,'F');
    doc.setFont('helvetica','bold').setFontSize(12).setTextColor(theme.ink);
    doc.text(q,26,y+12,{maxWidth:157});
    doc.setFont('times','normal').setFontSize(14);
    if(lines.length) lines.forEach((line,j)=>doc.text(line,26,y+25+7*j));
    else for(const offset of [23,32,41]) doc.setDrawColor(theme.accent).setLineWidth(.15).line(26,y+offset,183,y+offset);
    y+=height;
  }
  return doc;
}

export function GuidedBook({kind,questions}:{kind:Kind; questions:readonly string[]}) {
  const edition=usePurchasedEdition();
  const [recipient,setRecipient]=useState('');
  const [answers,setAnswers]=useState(()=>questions.map(()=>''));
  const [index,setIndex]=useState(0);
  const [error,setError]=useState(false);
  function download(){
    // The current built-in PDF Type 1 font covers Latin text only.
    if([recipient,...answers].some(value=>/[^\u0020-\u00ff\s]/u.test(value))) {setError(true);return;}
    try {
      saveEditionPdf(book(kind,recipient,questions,answers),themes[kind].file,edition);
      setError(false);
    } catch {setError(true);}
  }
  return <div className="giftPanel">
    <label><SiteText copy={{es:'Para',en:'For',pt:'Para',zh:'送给'}}/><input maxLength={60} value={recipient} onChange={e=>setRecipient(e.target.value)}/></label>
    <label><SiteText copy={{es:'Elige una pregunta',en:'Choose a prompt',pt:'Escolha uma pergunta',zh:'选择回忆主题'}}/>
      <select value={index} style={{maxWidth:'100%'}} onChange={e=>setIndex(Number(e.target.value))}>
        {questions.map((question,i)=><option key={i} value={i}>{answers[i].trim()?'✓ ':''}{question}</option>)}
      </select></label>
    <label>{questions[index]}<textarea value={answers[index]} rows={4} maxLength={420} onChange={e=>setAnswers(answers.map((v,i)=>i===index?e.target.value:v))}/></label>
    <p>{answers.filter(v=>v.trim()).length} / {questions.length} · <SiteText copy={{
      es:'El PDF incluye tus respuestas. Déjalas en blanco para imprimir todas las preguntas en español.',
      en:'The PDF includes your answers. Leave all blank to print every Spanish prompt.',
      pt:'O PDF inclui suas respostas. Deixe tudo em branco para imprimir todas as perguntas em espanhol.',
      zh:'PDF 收录已填写的回答。全部留空可打印整套西语问题。'}}/></p>
    <button className="ctaButton" onClick={download}><SiteText copy={{es:'Descargar PDF',en:'Download PDF',pt:'Baixar PDF',zh:'下载 PDF'}}/></button>
    {error&&<p role="alert"><SiteText copy={{es:'Usa letras latinas sin emojis e inténtalo de nuevo.',en:'Use Latin characters without emoji and try again.',pt:'Use letras latinas sem emojis e tente novamente.',zh:'当前文件支持拉丁字母，请移除其他字符及表情后再试。'}}/></p>}
  </div>;
}
