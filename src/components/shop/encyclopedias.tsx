'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

type Entry = { name: string; en: string; habitat: string; fact: string };

export const OCEAN: readonly Entry[] = [
  { name: 'Ballena azul', en: 'Blue whale', habitat: 'Océanos', fact: 'El animal más grande que ha existido.' },
  { name: 'Delfín', en: 'Dolphin', habitat: 'Océanos', fact: 'Mamífero marino muy social e inteligente.' },
  { name: 'Tiburón', en: 'Shark', habitat: 'Océanos', fact: 'Sentido del olfato muy desarrollado.' },
  { name: 'Pulpo', en: 'Octopus', habitat: 'Fondos marinos', fact: 'Tres corazones y cambia de color.' },
  { name: 'Medusa', en: 'Jellyfish', habitat: 'Océanos', fact: 'Cuerpo gelatinoso, algunas son bioluminiscentes.' },
  { name: 'Estrella de mar', en: 'Starfish', habitat: 'Fondos costeros', fact: 'Puede regenerar brazos perdidos.' },
  { name: 'Caballito de mar', en: 'Seahorse', habitat: 'Aguas costeras', fact: 'El macho lleva los huevos.' },
  { name: 'Coral', en: 'Coral', habitat: 'Arrecifes', fact: 'Colonia de pólipos que forma arrecifes.' },
  { name: 'Tortuga marina', en: 'Sea turtle', habitat: 'Océanos', fact: 'Recorre miles de kilómetros.' },
  { name: 'Pez payaso', en: 'Clownfish', habitat: 'Arrecifes', fact: 'Vive entre anémonas.' },
  { name: 'Mantarraya', en: 'Manta ray', habitat: 'Océanos', fact: 'Nada con grandes aletas como alas.' },
  { name: 'Orca', en: 'Orca', habitat: 'Océanos', fact: 'Depredador marino en la cima de la cadena.' },
  { name: 'Foca', en: 'Seal', habitat: 'Costas frías', fact: 'Mamífero marino que descansa en tierra.' },
  { name: 'León marino', en: 'Sea lion', habitat: 'Costas', fact: 'Camina sobre sus aletas traseras.' },
  { name: 'Pingüino', en: 'Penguin', habitat: 'Costas frías', fact: 'Ave marina que no vuela.' },
  { name: 'Anguila', en: 'Eel', habitat: 'Ríos y mares', fact: 'Cuerpo alargado y resbaladizo.' },
  { name: 'Pez globo', en: 'Pufferfish', habitat: 'Arrecifes', fact: 'Se infla para defenderse.' },
  { name: 'Cangrejo', en: 'Crab', habitat: 'Costas y fondos', fact: 'Tiene pinzas y camina de lado.' },
  { name: 'Langosta', en: 'Lobster', habitat: 'Fondos marinos', fact: 'Crustáceo con grandes pinzas.' },
  { name: 'Calamar', en: 'Squid', habitat: 'Océanos', fact: 'Nada por propulsión a chorro.' },
  { name: 'Esponja de mar', en: 'Sea sponge', habitat: 'Fondos marinos', fact: 'Animal simple que filtra agua.' },
  { name: 'Anémona', en: 'Anemone', habitat: 'Arrecifes', fact: 'Pólipo con tentáculos urticantes.' },
  { name: 'Erizo de mar', en: 'Sea urchin', habitat: 'Fondos rocosos', fact: 'Cuerpo cubierto de púas.' },
  { name: 'Narval', en: 'Narwhal', habitat: 'Ártico', fact: 'Tiene un colmillo largo en espiral.' },
  { name: 'Beluga', en: 'Beluga', habitat: 'Ártico', fact: 'Ballena blanca muy vocal.' },
  { name: 'Morsa', en: 'Walrus', habitat: 'Ártico', fact: 'Tiene largos colmillos.' },
  { name: 'Pez espada', en: 'Swordfish', habitat: 'Océanos', fact: 'Tiene un pico largo y plano.' },
  { name: 'Atún', en: 'Tuna', habitat: 'Océanos', fact: 'Nada rápido y es migratorio.' },
  { name: 'Salmón', en: 'Salmon', habitat: 'Ríos y mares', fact: 'Migra del mar al río para desovar.' },
  { name: 'Plancton', en: 'Plankton', habitat: 'Océanos', fact: 'Base de la cadena alimentaria marina.' },
];

export const PLANTS: readonly Entry[] = [
  { name: 'Girasol', en: 'Sunflower', habitat: 'Campos', fact: 'Su flor sigue al sol.' },
  { name: 'Cactus', en: 'Cactus', habitat: 'Desiertos', fact: 'Almacena agua en su tallo.' },
  { name: 'Orquídea', en: 'Orchid', habitat: 'Selvas', fact: 'Familia con miles de especies.' },
  { name: 'Rosa', en: 'Rose', habitat: 'Jardines', fact: 'Flor cultivada desde la antigüedad.' },
  { name: 'Café', en: 'Coffee', habitat: 'Trópicos', fact: 'De sus frutos se obtiene la bebida.' },
  { name: 'Cacao', en: 'Cacao', habitat: 'Trópicos', fact: 'De sus semillas se hace el chocolate.' },
  { name: 'Papa', en: 'Potato', habitat: 'Andes', fact: 'Tubérculo originario de los Andes.' },
  { name: 'Maíz', en: 'Corn', habitat: 'América', fact: 'Cereal básico en muchas culturas.' },
  { name: 'Victoria amazónica', en: 'Amazon water lily', habitat: 'Amazonía', fact: 'Hojas flotantes enormes.' },
  { name: 'Bambú', en: 'Bamboo', habitat: 'Trópicos', fact: 'Crece muy rápido.' },
  { name: 'Helecho', en: 'Fern', habitat: 'Bosques húmedos', fact: 'Planta antigua sin flores.' },
  { name: 'Musgo', en: 'Moss', habitat: 'Lugares húmedos', fact: 'Retiene agua en su superficie.' },
  { name: 'Lavanda', en: 'Lavender', habitat: 'Mediterráneo', fact: 'Aromática usada en aceites.' },
  { name: 'Albahaca', en: 'Basil', habitat: 'Jardines', fact: 'Hierba aromática culinaria.' },
  { name: 'Menta', en: 'Mint', habitat: 'Jardines', fact: 'Hierba refrescante y aromática.' },
  { name: 'Tomate', en: 'Tomato', habitat: 'América', fact: 'Fruto usado como verdura.' },
  { name: 'Aguacate', en: 'Avocado', habitat: 'Trópicos', fact: 'Fruto rico en grasas saludables.' },
  { name: 'Pino', en: 'Pine', habitat: 'Bosques', fact: 'Árbol de hoja perenne.' },
  { name: 'Roble', en: 'Oak', habitat: 'Bosques templados', fact: 'Árbol longevo de madera dura.' },
  { name: 'Eucalipto', en: 'Eucalyptus', habitat: 'Australia', fact: 'Árbol de rápido crecimiento.' },
  { name: 'Coco', en: 'Coconut', habitat: 'Costas tropicales', fact: 'Palmera de fruto versátil.' },
  { name: 'Plátano', en: 'Banana', habitat: 'Trópicos', fact: 'Fruto cultivado en todo el mundo.' },
  { name: 'Arroz', en: 'Rice', habitat: 'Arrozales', fact: 'Cereal base de la alimentación mundial.' },
  { name: 'Trigo', en: 'Wheat', habitat: 'Campos', fact: 'Cereal usado para harina y pan.' },
  { name: 'Aloe vera', en: 'Aloe', habitat: 'Zonas áridas', fact: 'Gel usado en cosmética y cuidado.' },
  { name: 'Sábila', en: 'Aloe', habitat: 'Zonas áridas', fact: 'Planta suculenta medicinal.' },
  { name: 'Clavel', en: 'Carnation', habitat: 'Jardines', fact: 'Flor de colores variados.' },
  { name: 'Tulipán', en: 'Tulip', habitat: 'Climas templados', fact: 'Bulbo de flor primaveral.' },
  { name: 'Margarita', en: 'Daisy', habitat: 'Prados', fact: 'Flor silvestre común.' },
  { name: 'Hiedra', en: 'Ivy', habitat: 'Muros y bosques', fact: 'Planta trepadora de hoja perenne.' },
];

function renderBook(doc: jsPDF, title: string, entries: readonly Entry[], fill: [number, number, number]) {
  const W = 210, M = 20, H = 297;
  doc.setFillColor(fill[0], fill[1], fill[2]); doc.rect(0, 0, W, H, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(title, W / 2, 80, { align: 'center' });
  doc.setFontSize(11); doc.setFont('helvetica', 'normal');
  doc.text(`${entries.length} especies · Datos verificados · CitaFuego Shop`, W / 2, 94, { align: 'center' });
  doc.addPage(); doc.setTextColor(30, 30, 30);
  let y = 25;
  entries.forEach((a) => {
    if (y > H - 36) { doc.addPage(); y = 25; }
    doc.setFillColor(fill[0] === 22 ? 240 : 224, fill[0] === 22 ? 253 : 245, fill[0] === 22 ? 244 : 250);
    doc.roundedRect(M, y - 10, W - M * 2, 30, 3, 3, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(fill[0], fill[1], fill[2]);
    doc.text(a.name, M + 8, y + 2);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(70, 70, 70);
    doc.text(`${a.en} · ${a.habitat}`, M + 8, y + 12);
    doc.setFontSize(10); doc.setTextColor(50, 50, 50);
    doc.text(doc.splitTextToSize(a.fact, W - M * 2 - 16).slice(0, 1), M + 8, y + 20);
    y += 36;
  });
}

export function OceanBook(){
  const edition = usePurchasedEdition();
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  function download(){ setBusy(true); setNotice(''); try { const doc = new jsPDF({ unit: 'mm', format: 'a4' }); renderBook(doc, 'Enciclopedia de vida marina', OCEAN, [8, 90, 140]); saveEditionPdf(doc, 'enciclopedia-oceanos.pdf', edition); setNotice('Descargado (PDF).'); } catch (e) { setNotice('Error: ' + String((e as Error).message)); } finally { setBusy(false); } }
  return <div className="giftPanel"><p>{OCEAN.length} especies marinas con datos verificados.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy ? 'Generando…' : freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice ? <p className="giftHint">{notice}</p> : null}</div>;
}

export function PlantBook(){
  const edition = usePurchasedEdition();
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  function download(){ setBusy(true); setNotice(''); try { const doc = new jsPDF({ unit: 'mm', format: 'a4' }); renderBook(doc, 'Enciclopedia de plantas', PLANTS, [22, 101, 52]); saveEditionPdf(doc, 'enciclopedia-plantas.pdf', edition); setNotice('Descargado (PDF).'); } catch (e) { setNotice('Error: ' + String((e as Error).message)); } finally { setBusy(false); } }
  return <div className="giftPanel"><p>{PLANTS.length} plantas con datos verificados.</p><button className="ctaButton" disabled={busy} onClick={download}>{busy ? 'Generando…' : freeAccess || edition ? 'Descargar PDF' : 'Descargar PDF (muestra)'}</button>{notice ? <p className="giftHint">{notice}</p> : null}</div>;
}
