'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

export const COUPLE_CHALLENGE: readonly { day: number; task: string; why: string }[] = [
  { day: 1, task: 'Escríbanse una nota de agradecimiento.', why: 'Empezar reconociendo lo bueno.' },
  { day: 2, task: 'Coman juntos sin pantallas.', why: 'Presencia real en la mesa.' },
  { day: 3, task: 'Cuéntense su recuerdo favorito juntos.', why: 'Reforzar lo compartido.' },
  { day: 4, task: 'Hagan una lista de 5 sueños en común.', why: 'Alinear metas.' },
  { day: 5, task: 'Den un paseo de 20 minutos hablando.', why: 'Conversación sin distracciones.' },
  { day: 6, task: 'Preparen juntos una comida nueva.', why: 'Trabajo en equipo.' },
  { day: 7, task: 'Díganse tres cosas que admiran del otro.', why: 'Expresar aprecio.' },
  { day: 8, task: 'Vean fotos o videos viejos.', why: 'Recordar la historia.' },
  { day: 9, task: 'Planeen una cita sorpresa por turnos.', why: 'Mantener la chispa.' },
  { day: 10, task: 'Pregúntense cómo se sienten hoy, de verdad.', why: 'Chequeo emocional.' },
  { day: 11, task: 'Hagan algo que al otro le gusta y a ti no tanto.', why: 'Ceder por amor.' },
  { day: 12, task: 'Escriban una carta corta a mano.', why: 'Lo tangible importa.' },
  { day: 13, task: 'Bailen una canción juntos.', why: 'Risa y conexión.' },
  { day: 14, task: 'Cuenten algo que nunca se han dicho.', why: 'Vulnerabilidad.' },
  { day: 15, task: 'Cocinen el plato favorito del otro.', why: 'Detalle personal.' },
  { day: 16, task: 'Hagan una lista de gratitud en pareja.', why: 'Enfoque positivo.' },
  { day: 17, task: 'Tengan una noche sin redes ni TV.', why: 'Atención plena.' },
  { day: 18, task: 'Regálense un masaje de 10 minutos.', why: 'Cuidado mutuo.' },
  { day: 19, task: 'Aprendan algo nuevo juntos.', why: 'Crecer en equipo.' },
  { day: 20, task: 'Digansen qué les da seguridad en la relación.', why: 'Construir confianza.' },
  { day: 21, task: 'Hagan un picnic o cena especial en casa.', why: 'Celebrar lo cotidiano.' },
  { day: 22, task: 'Cuenten su primer recuerdo del otro.', why: 'Revisitar el inicio.' },
  { day: 23, task: 'Pídanse disculpas por algo pendiente.', why: 'Cerrar heridas.' },
  { day: 24, task: 'Hagan ejercicio o estírense juntos.', why: 'Bienestar compartido.' },
  { day: 25, task: 'Escríbanse una meta para este mes.', why: 'Compromiso.' },
  { day: 26, task: 'Vean una película que eligió el otro.', why: 'Interés mutuo.' },
  { day: 27, task: 'Hagan un plan de ahorro o proyecto juntos.', why: 'Construir futuro.' },
  { day: 28, task: 'Díganse qué les gusta de su rutina.', why: 'Valorar lo estable.' },
  { day: 29, task: 'Tengan una conversación sin interrumpirse.', why: 'Escucha activa.' },
  { day: 30, task: 'Celebren el mes con algo especial.', why: 'Reconocer el avance.' },
  { day: 31, task: 'Salgan a caminar a un lugar nuevo.', why: 'Novedad.' },
  { day: 32, task: 'Hagan una lista de canciones que los representen.', why: 'Banda sonora propia.' },
  { day: 33, task: 'Practiquen un hobby del otro.', why: 'Empatía.' },
  { day: 34, task: 'Cuenten un miedo y pidan apoyo.', why: 'Acompañarse.' },
  { day: 35, task: 'Organicen juntos el espacio que comparten.', why: 'Armonía.' },
  { day: 36, task: 'Díganse un cumplido específico.', why: 'Aprecio concreto.' },
  { day: 37, task: 'Hagan una videollamada o nota de voz cariñosa si están lejos.', why: 'Mantener cercanía.' },
  { day: 38, task: 'Planeen un viaje (real o soñado).', why: 'Ilusión compartida.' },
  { day: 39, task: 'Revisen y actualicen sus metas de pareja.', why: 'Reencaminar.' },
  { day: 40, task: 'Hagan una foto juntos para el recuerdo.', why: 'Documentar la historia.' },
];

export function CoupleChallenge(){
  const edition = usePurchasedEdition();
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  function download(){
    setBusy(true); setNotice('');
    try{
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const W = 210, M = 20, H = 297;
      doc.setFillColor(157, 23, 77); doc.rect(0, 0, W, H, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
      doc.text('Reto de 40 días en pareja', W / 2, 80, { align: 'center' });
      doc.setFontSize(11); doc.setFont('helvetica', 'normal');
      doc.text(`${COUPLE_CHALLENGE.length} tareas de conexión · CitaFuego Shop`, W / 2, 94, { align: 'center' });
      doc.addPage(); doc.setTextColor(30, 30, 30);
      let y = 25;
      COUPLE_CHALLENGE.forEach((c) => {
        if (y > H - 30) { doc.addPage(); y = 25; }
        doc.setFillColor(253, 242, 248); doc.roundedRect(M, y - 10, W - M * 2, 26, 3, 3, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(157, 23, 77);
        doc.text(`Día ${c.day}: ${c.task}`, M + 8, y + 2);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90, 90, 90);
        doc.text(doc.splitTextToSize(c.why, W - M * 2 - 16).slice(0, 2), M + 8, y + 12);
        y += 32;
      });
      saveEditionPdf(doc, 'reto-40-dias-pareja.pdf', edition);
      setNotice('Reto descargado (PDF).');
    } catch (e) { setNotice('Error: ' + String((e as Error).message)); }
    finally { setBusy(false); }
  }
  return <div className="giftPanel"><p>{COUPLE_CHALLENGE.length} tareas de conexión para parejas.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy ? 'Generando…' : freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice ? <p className="giftHint">{notice}</p> : null}</div>;
}
