'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

type Phrase = { es: string; en: string };
export const TRAVEL_ENGLISH: readonly Phrase[] = [
  { es: 'Hola', en: 'Hello' }, { es: 'Gracias', en: 'Thank you' }, { es: 'Por favor', en: 'Please' },
  { es: '¿Cuánto cuesta?', en: 'How much is it?' }, { es: '¿Dónde está el baño?', en: 'Where is the bathroom?' },
  { es: 'No entiendo', en: 'I do not understand' }, { es: '¿Habla español?', en: 'Do you speak Spanish?' },
  { es: 'Necesito ayuda', en: 'I need help' }, { es: 'La cuenta, por favor', en: 'The bill, please' },
  { es: '¿Dónde está la estación?', en: 'Where is the station?' }, { es: 'Un boleto, por favor', en: 'One ticket, please' },
  { es: 'Estoy perdido/a', en: 'I am lost' }, { es: '¿A qué hora sale?', en: 'What time does it leave?' },
  { es: 'Me gustaría reservar', en: 'I would like to book' }, { es: 'Tengo una reserva', en: 'I have a reservation' },
  { es: '¿Puede ayudarme?', en: 'Can you help me?' }, { es: '¿Dónde puedo cambiar dinero?', en: 'Where can I exchange money?' },
  { es: 'Soy alérgico/a a…', en: 'I am allergic to…' }, { es: 'Sin picante, por favor', en: 'Not spicy, please' },
  { es: 'Agua, por favor', en: 'Water, please' }, { es: 'La salida', en: 'The exit' },
  { es: 'La entrada', en: 'The entrance' }, { es: '¿Cuánto tarda?', en: 'How long does it take?' },
  { es: 'Llamen a un médico', en: 'Call a doctor' }, { es: 'Es una emergencia', en: 'It is an emergency' },
  { es: '¿Dónde está el hotel?', en: 'Where is the hotel?' }, { es: 'Quiero ir a…', en: 'I want to go to…' },
  { es: '¿Está lejos?', en: 'Is it far?' }, { es: '¿Está cerca?', en: 'Is it near?' },
  { es: 'Me llamo…', en: 'My name is…' }, { es: 'Mucho gusto', en: 'Nice to meet you' },
];

export const TRAVEL_SPANISH: readonly Phrase[] = [
  { es: 'Hello', en: 'Hola' }, { es: 'Thank you', en: 'Gracias' }, { es: 'Please', en: 'Por favor' },
  { es: 'How much is it?', en: '¿Cuánto cuesta?' }, { es: 'Where is the bathroom?', en: '¿Dónde está el baño?' },
  { es: 'I do not understand', en: 'No entiendo' }, { es: 'Do you speak English?', en: '¿Habla inglés?' },
  { es: 'I need help', en: 'Necesito ayuda' }, { es: 'The bill, please', en: 'La cuenta, por favor' },
  { es: 'Where is the station?', en: '¿Dónde está la estación?' }, { es: 'One ticket, please', en: 'Un boleto, por favor' },
  { es: 'I am lost', en: 'Estoy perdido/a' }, { es: 'What time does it leave?', en: '¿A qué hora sale?' },
  { es: 'I would like to book', en: 'Me gustaría reservar' }, { es: 'I have a reservation', en: 'Tengo una reserva' },
  { es: 'Can you help me?', en: '¿Puede ayudarme?' }, { es: 'Where can I exchange money?', en: '¿Dónde puedo cambiar dinero?' },
  { es: 'I am allergic to…', en: 'Soy alérgico/a a…' }, { es: 'Not spicy, please', en: 'Sin picante, por favor' },
  { es: 'Water, please', en: 'Agua, por favor' }, { es: 'The exit', en: 'La salida' },
  { es: 'The entrance', en: 'La entrada' }, { es: 'How long does it take?', en: '¿Cuánto tarda?' },
  { es: 'Call a doctor', en: 'Llamen a un médico' }, { es: 'It is an emergency', en: 'Es una emergencia' },
  { es: 'Where is the hotel?', en: '¿Dónde está el hotel?' }, { es: 'I want to go to…', en: 'Quiero ir a…' },
  { es: 'Is it far?', en: '¿Está lejos?' }, { es: 'Is it near?', en: '¿Está cerca?' },
  { es: 'My name is…', en: 'Me llamo…' }, { es: 'Nice to meet you', en: 'Mucho gusto' },
];

function renderPhrases(doc: jsPDF, title: string, phrases: readonly Phrase[], fill: [number, number, number]) {
  const W = 210, M = 20, H = 297;
  doc.setFillColor(fill[0], fill[1], fill[2]); doc.rect(0, 0, W, H, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(title, W / 2, 80, { align: 'center' });
  doc.setFontSize(11); doc.setFont('helvetica', 'normal');
  doc.text(`${phrases.length} expresiones útiles · CitaFuego Shop`, W / 2, 94, { align: 'center' });
  doc.addPage(); doc.setTextColor(30, 30, 30);
  let y = 25;
  phrases.forEach((p) => {
    if (y > H - 24) { doc.addPage(); y = 25; }
    doc.setFillColor(240, 245, 255); doc.roundedRect(M, y - 9, W - M * 2, 20, 3, 3, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(fill[0], fill[1], fill[2]);
    doc.text(p.es, M + 8, y + 2);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(70, 70, 70);
    doc.text(p.en, M + 8, y + 10);
    y += 24;
  });
}

export function TravelEnglish(){
  const edition = usePurchasedEdition();
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  function download(){ setBusy(true); setNotice(''); try { const doc = new jsPDF({ unit: 'mm', format: 'a4' }); renderPhrases(doc, 'Inglés para viajar', TRAVEL_ENGLISH, [30, 64, 175]); saveEditionPdf(doc, 'ingles-para-viajar.pdf', edition); setNotice('Descargado (PDF).'); } catch (e) { setNotice('Error: ' + String((e as Error).message)); } finally { setBusy(false); } }
  return <div className="giftPanel"><p>{TRAVEL_ENGLISH.length} expresiones útiles de viaje.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy ? 'Generando…' : freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice ? <p className="giftHint">{notice}</p> : null}</div>;
}

export function TravelSpanish(){
  const edition = usePurchasedEdition();
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  function download(){ setBusy(true); setNotice(''); try { const doc = new jsPDF({ unit: 'mm', format: 'a4' }); renderPhrases(doc, 'Español para viajar', TRAVEL_SPANISH, [180, 83, 9]); saveEditionPdf(doc, 'espanol-para-viajar.pdf', edition); setNotice('Descargado (PDF).'); } catch (e) { setNotice('Error: ' + String((e as Error).message)); } finally { setBusy(false); } }
  return <div className="giftPanel"><p>{TRAVEL_SPANISH.length} expresiones útiles de viaje.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy ? 'Generando…' : freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice ? <p className="giftHint">{notice}</p> : null}</div>;
}
