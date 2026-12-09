'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

const GRAD: readonly string[] = [
  'Tu mayor logro durante los estudios', 'Un profesor o profesora que te marcó', 'Tu materia favorita y por qué',
  'Un compañero/a que te acompañó', 'El reto más difícil que superaste', 'Tu mejor recuerdo del aula',
  'Lo que aprendiste fuera de clases', 'Una meta para después de graduarte', 'Qué te gustaría estudiar o hacer',
  'Un consejo para quien empieza', 'Tu lugar favorito del campus o colegio', 'Un proyecto del que estés orgulloso',
  'Cómo celebraste la graduación', 'Un mensaje para tu familia', 'Qué agradeces de esta etapa',
  'Tu primer día vs tu último día', 'Una anécdota de exámenes', 'Un amigo que quieres recordar',
  'Qué te llevas de esta experiencia', 'Tu sueño profesional', 'Un error que te enseñó',
  'Qué quieres lograr en 5 años', 'Un recuerdo de graduación', 'Tu frase de cierre',
  'Qué le dirías a tu yo del inicio', 'Lo que más extrañarás', 'Tu siguiente paso',
  'Una meta de aprendizaje', 'Qué significa crecer para ti', 'Un agradecimiento final',
];
const FAREWELL: readonly string[] = [
  'Tu primer recuerdo de trabajar con esa persona', 'Un proyecto que hicieron juntos', 'Una anécdota graciosa',
  'Lo que admiras de esa persona', 'Algo que te enseñó', 'Un consejo que te dio', 'Tu mejor momento en equipo',
  'Qué agradeces de su tiempo juntos', 'Un logro que compartieron', 'Cómo te ayudó en un momento difícil',
  'Una frase o manía que recuerdas', 'Un almuerzo o pausa memorable', 'Lo que dirás para despedirte',
  'Un deseo para su nuevo camino', 'Qué extrañarás', 'Una promesa de mantener el contacto',
  'Un recuerdo de la oficina o equipo', 'Lo que cambió gracias a esa persona', 'Una lección profesional',
  'Un viaje o evento juntos', 'Qué le regalarías de despedida', 'Un brindis o mensaje final',
  'Cómo empezó su relación laboral', 'Un reto que superaron juntos', 'Lo que más valoras de su trabajo',
  'Una cualidad que quieres imitar', 'Un recuerdo divertido de una reunión', 'Qué le deseas para el futuro',
  'Una tradición del equipo', 'Tu mensaje de agradecimiento',
];
const PET: readonly string[] = [
  'Cómo llegó tu mascota a tu vida', 'El día que la conociste', 'Su nombre y por qué lo elegiste',
  'Su primer día en casa', 'Una travesura inolvidable', 'Su comida favorita', 'Su juguete favorito',
  'Un lugar donde le gusta dormir', 'Su mejor foto', 'Una costumbre curiosa', 'Cómo te recibe al llegar',
  'Un paseo o juego especial', 'Su relación con otros animales', 'Un susto que pasaron juntos',
  'Lo que aprendiste de tu mascota', 'Un momento de ternura', 'Su sonido o ladrido/maullido característico',
  'Cómo celebra sus cumpleaños', 'Una visita al veterinario memorable', 'Su lugar favorito de la casa',
  'Un apodo cariñoso', 'Lo que más te hace reír', 'Un hábito que solo tú conoces',
  'Cómo te acompaña en los días difíciles', 'Un recuerdo de cachorro', 'Qué le regalarías',
  'Lo que le agradeces', 'Un deseo para su bienestar', 'Su momento más valiente', 'Un mensaje de amor para tu mascota',
];

function renderList(doc: jsPDF, title: string, items: readonly string[], fill: [number, number, number]) {
  const W = 210, H = 297, M = 15;
  doc.setFillColor(fill[0], fill[1], fill[2]); doc.rect(0, 0, W, H, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
  doc.text(title, W / 2, 130, { align: 'center' });
  doc.addPage(); doc.setTextColor(30, 30, 30);
  let y = 22;
  items.forEach((p, i) => {
    if (y > H - 24) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(fill[0], fill[1], fill[2]);
    doc.text(`${i + 1}. ${p}`, M, y);
    y += 9;
  });
}

export function GraduationBook(){
  const edition = usePurchasedEdition();
  const [b,setB]=useState(false); const [n,setN]=useState('');
  function dl(){ setB(true); setN(''); try { const d=new jsPDF({unit:'mm',format:'a4'}); renderList(d,'Álbum de graduación',GRAD,[91,33,182]); saveEditionPdf(d, 'album-graduacion.pdf', edition); setN('Descargado (PDF).'); } catch(e){ setN('Error: '+String((e as Error).message)); } finally{ setB(false); } }
  return <div className="giftPanel"><p>{GRAD.length} preguntas para registrar tu graduación.</p><button className="ctaButton" disabled={b} onClick={dl}>{b?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{n?<p className="giftHint">{n}</p>:null}</div>;
}
export function FarewellBook(){
  const edition = usePurchasedEdition();
  const [b,setB]=useState(false); const [n,setN]=useState('');
  function dl(){ setB(true); setN(''); try { const d=new jsPDF({unit:'mm',format:'a4'}); renderList(d,'Álbum de despedida',FAREWELL,[180,83,9]); saveEditionPdf(d, 'album-despedida.pdf', edition); setN('Descargado (PDF).'); } catch(e){ setN('Error: '+String((e as Error).message)); } finally{ setB(false); } }
  return <div className="giftPanel"><p>{FAREWELL.length} preguntas para despedir a un compañero.</p><button className="ctaButton" disabled={b} onClick={dl}>{b?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{n?<p className="giftHint">{n}</p>:null}</div>;
}
export function PetBook(){
  const edition = usePurchasedEdition();
  const [b,setB]=useState(false); const [n,setN]=useState('');
  function dl(){ setB(true); setN(''); try { const d=new jsPDF({unit:'mm',format:'a4'}); renderList(d,'Álbum de recuerdos de mascota',PET,[22,101,52]); saveEditionPdf(d, 'libro-recuerdos-mascota.pdf', edition); setN('Descargado (PDF).'); } catch(e){ setN('Error: '+String((e as Error).message)); } finally{ setB(false); } }
  return <div className="giftPanel"><p>{PET.length} preguntas para recordar a tu mascota.</p><button className="ctaButton" disabled={b} onClick={dl}>{b?'Generando…':freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{n?<p className="giftHint">{n}</p>:null}</div>;
}
