import type {jsPDF} from 'jspdf';
import type {ReportSection} from './cultural-reports';
import {skyCalendar} from './sky-calendar.ts';
import {astrologyEntertainment} from './disclosures.ts';

const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const questions=[
  '¿Qué merece un lugar fijo en tu semana?', '¿A quién pedirías una segunda opinión?',
  '¿Qué pequeño avance puedes demostrar?', '¿Qué compromiso podrías simplificar?',
  '¿Qué te gustaría aprender de otra persona?', '¿Qué hábito te ha dado más tiempo?',
  '¿Qué probarías si solo tuvieras diez minutos?', '¿Qué conversación te ayudaría a avanzar?',
  '¿Qué merece otra oportunidad este trimestre?', '¿Qué puedes terminar esta semana?',
  '¿A quién quieres agradecer su ayuda?', '¿Qué aprendizaje llevarás al próximo año?'
];

export function annualPages(pdf:jsPDF,sign:string,sections:ReportSection[]){
 const ink='#1f2242',gold='#a05932',muted='#52536a';
 const phases=skyCalendar(2027).filter(e=>e.group==='moon').map(e=>({
   title:e.title,utc:e.date.toISOString(),lima:new Date(e.date.getTime()-5*3600000).toISOString()
 }));
 const label=(s:string,x:number,y:number,size=10,color=ink,bold=false)=>{
   pdf.setTextColor(color);pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.text(s,x,y);
 };
 function heading(section:string,title:string){
   pdf.setFillColor('#fbf7ef');pdf.rect(0,0,210,297,'F');
   pdf.setFillColor(ink);pdf.rect(0,0,210,55,'F');
   pdf.setDrawColor('#bb9063');pdf.setLineWidth(.24);
   for(const r of [14,19,24])pdf.circle(173,27,r);
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     pdf.setFillColor('#ffd594');pdf.circle(173+19*Math.cos(a),27+19*Math.sin(a),i%3?.65:1.25,'F');
   }
   pdf.circle(173,27,9,'F');pdf.setFillColor(ink);pdf.circle(176,25,8.4,'F');
   label('C I T A F U E G O    /    A S T R O                                  2 0 2 7',17,14,9,'#edc898',true);
   pdf.setFont('times','normal');pdf.setFontSize(30);pdf.setTextColor('#fff8ef');pdf.text(title,17,33);
   label(section,17,45,11,'#efe5ce');
   label(astrologyEntertainment.es,17,274,9,muted);
 }
 function lines(text:string,y:number){
   pdf.setFont('helvetica','normal');pdf.setFontSize(11);
   for(const l of pdf.splitTextToSize(text,171) as string[]){label(l,17,y,11);y+=5.5}
   return y;
 }
 heading('Informe astrológico 2027   /   Guía de reflexión',sign);
 let y=72;
 for(const s of sections.filter(s=>!months.includes(s.title))){
   label(s.title,17,y,14,gold,true);y+=9;
   for(const l of s.lines)y=lines(l,y);
   y+=9;
 }
 label('Tu brújula para 2027',17,y,14,gold,true);
 y=lines('Elige una prioridad para cada trimestre. Anota una acción que puedas repetir y una señal concreta para reconocer tu progreso.',y+9);
 for(let i=1;i<=3;i++){pdf.setDrawColor('#c8bcaa');pdf.line(17,y+i*10,192,y+i*10)}
 for(let q=0;q<4;q++){
   pdf.addPage();heading(sign+'   /   '+months[q*3]+' - '+months[q*3+2],'Trimestre 0'+(q+1));
   for(let j=0;j<3;j++){
     const i=q*3+j,month=months[i],s=sections.find(s=>s.title===month);
     if(!s)throw Error('Missing annual section');
     const top=63+j*65;
     pdf.setFillColor('#ffffff');pdf.roundedRect(15,top,180,61,3,3,'F');
     label(String(i+1).padStart(2,'0')+'   '+month,20,top+10,14,gold,true);
     label(s.lines[0],20,top+19,10);
     label(questions[i],20,top+27,10,ink,true);
     pdf.setDrawColor('#ddcfba');pdf.line(20,top+39,189,top+39);
     const events=phases.filter(e=>Number(e.utc.slice(5,7))===i+1);
     events.forEach((e,k)=>{
       const x=20+k*34;
       label(e.title,x,top+46,8,muted,true);
       label(e.lima.slice(8,10)+'/'+e.lima.slice(5,7)+'   '+e.lima.slice(11,16),x,top+51,8);
       label(e.utc.slice(8,10)+'/'+e.utc.slice(5,7)+'   '+e.utc.slice(11,16),x,top+56,8,muted);
     });
   }
   label('Fases por mes UTC    /    Primera fila: Lima (UTC-5)    /    Segunda fila: UTC    /    Día y mes',17,266,9,muted);
 }
}
