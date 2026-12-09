'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

// Real instant-download product generators (browser-local, no paid AI).
export const GREEN_TASKS: readonly { title: string; detail: string; area: string }[] = [
  { title: 'Ducha en 5 minutos', detail: 'Reduce el tiempo bajo el agua y cierra el grifo al enjabonarte.', area: 'Agua' },
  { title: 'Cierra el grifo al cepillarte', detail: 'Ahorra varios litros por minuto cada mañana.', area: 'Agua' },
  { title: 'Revisa fugas en casa', detail: 'Una gotera de 1 gota/segundo pierde más de 8 litros al día.', area: 'Agua' },
  { title: 'Reutiliza una botella de agua', detail: 'Llena tu botella en vez de comprar una nueva.', area: 'Plástico' },
  { title: 'Lleva bolsa reutilizable', detail: 'Evita las bolsas plásticas de un solo uso al comprar.', area: 'Plástico' },
  { title: 'Separa tus residuos', detail: 'Divide orgánicos, reciclables y resto según tu ciudad.', area: 'Reciclaje' },
  { title: 'Composta restos de cocina', detail: 'Cáscaras y vegetales pueden convertirse en abono.', area: 'Residuos' },
  { title: 'Apaga luces al salir', detail: 'Reduce el consumo innecesario de energía.', area: 'Energía' },
  { title: 'Desenchufa aparatos en espera', detail: 'Los cargadores y aparatos en standby siguen consumiendo.', area: 'Energía' },
  { title: 'Usa luz natural', detail: 'Abre cortinas y aprovecha el día antes de encender.', area: 'Energía' },
  { title: 'Camina trayectos cortos', detail: 'Sustituye el auto por caminar para distancias breves.', area: 'Movilidad' },
  { title: 'Usa transporte público o bici', detail: 'Reduce tu huella de carbono en el trayecto diario.', area: 'Movilidad' },
  { title: 'Compra solo lo necesario', detail: 'Planifica tus compras para evitar desperdicio de comida.', area: 'Consumo' },
  { title: 'Guarda bien tus alimentos', detail: 'Conserva frutas y verduras para que duren más.', area: 'Consumo' },
  { title: 'Aprovecha las sobras', detail: 'Convierte las sobras en un nuevo plato en vez de botarlas.', area: 'Consumo' },
  { title: 'Repara antes de reemplazar', detail: 'Arregla ropa o aparatos pequeños en vez de comprar nuevos.', area: 'Consumo' },
  { title: 'Dona lo que no usas', detail: 'Ropa y objetos en buen estado pueden tener segunda vida.', area: 'Consumo' },
  { title: 'Planta una hierba en tu balcón', detail: 'Albahaca o culantro crecen fácil en una maceta.', area: 'Naturaleza' },
  { title: 'Riega tus plantas con agua reutilizada', detail: 'Usa agua de lavar vegetales para regar.', area: 'Naturaleza' },
  { title: 'Cuida un árbol o planta pública', detail: 'Riega y protege la vegetación de tu barrio.', area: 'Naturaleza' },
  { title: 'Reduce el papel', detail: 'Usa facturas digitales y reutiliza el papel por ambos lados.', area: 'Recursos' },
  { title: 'Imprime solo lo necesario', detail: 'Antes de imprimir, pregunta si realmente lo necesitas.', area: 'Recursos' },
  { title: 'Usa pilas recargables', detail: 'Reducen residuos tóxicos a largo plazo.', area: 'Recursos' },
  { title: 'Compra a granel', detail: 'Lleva tus envases y evita empaques innecesarios.', area: 'Consumo' },
  { title: 'Elige productos locales', detail: 'Menos transporte significa menos emisiones.', area: 'Consumo' },
  { title: 'Lava con carga completa', detail: 'Usa la lavadora solo cuando esté llena.', area: 'Energía' },
  { title: 'Seca la ropa al aire', detail: 'Evita la secadora cuando el clima lo permite.', area: 'Energía' },
  { title: 'Reduce el consumo de carne un día', detail: 'Un día sin carne reduce tu huella de agua y carbono.', area: 'Alimentación' },
  { title: 'Comparte un viaje en auto', detail: 'Coordina trayectos con vecinos o compañeros.', area: 'Movilidad' },
  { title: 'Habla de ecología con tu familia', detail: 'Comparte un hábito verde y propongan uno nuevo juntos.', area: 'Comunidad' },
];

export const DATE_IDEAS: readonly string[] = [
  'Picnic en un parque al atardecer', 'Noche de películas con su snack favorito', 'Cocinar juntos una receta nueva',
  'Caminata por la ciudad sin destino fijo', 'Visitar un museo o galería', 'Clase de baile en pareja',
  'Degustación de café o postres', 'Noche de juegos de mesa', 'Ver el amanecer juntos',
  'Paseo en bicicleta', 'Feria o mercado local', 'Maratón de su serie favorita',
  'Cena temática en casa', 'Karaoke improvisado', 'Día de spa casero',
  'Visitar un mirador', 'Tour de comida callejera', 'Pintar o dibujar juntos',
  'Tarde de lectura en una cafetería', 'Voluntariado juntos', 'Sesión de fotos casual',
  'Escalar o hacer deporte juntos', 'Noche de estrellas en un lugar abierto', 'Cocinar postres',
  'Visitar un zoológico o acuario', 'Tarde de manualidades', 'Concierto o presentación local',
  'Planear un viaje futuro', 'Tarde de preguntas profundas', 'Caminata al aire libre',
];

function pdfDoc(): jsPDF {
  return new jsPDF({ unit: 'mm', format: 'a4' });
}

export function GreenHandbook(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=pdfDoc();
      const W=210,M=20,H=297;
      doc.setFillColor(22,101,52);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(24);
      doc.text('30 días de vida verde',W/2,80,{align:'center'});
      doc.setFontSize(12);doc.setFont('helvetica','normal');
      doc.text('Hábitos sencillos y sostenibles para cada día · CitaFuego Shop',W/2,95,{align:'center'});
      doc.addPage();
      doc.setTextColor(30,30,30);
      let y=30;
      GREEN_TASKS.forEach((t,i)=>{
        if(y>H-30){doc.addPage();y=30;}
        doc.setFillColor(240,253,244);doc.roundedRect(M,y-8,W-M*2,26,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(22,101,52);
        doc.text(`${i+1}. ${t.title}`,M+8,y);
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(60,60,60);
        doc.text(t.detail,M+8,y+6);
        doc.setFontSize(9);doc.setTextColor(120,120,120);doc.text(t.area,W-M-8,y,{align:'right'});
        y+=30;
      });
      saveEditionPdf(doc, '30-dias-vida-verde.pdf', edition);
      setNotice('Manual descargado (A4, multi-página).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{GREEN_TASKS.length} tareas verdes revisadas. Descarga el manual completo en PDF.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar manual PDF' : 'Descargar manual PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}

export function DateCards(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=pdfDoc();
      const W=210,M=20,H=297;
      doc.setFillColor(157,23,77);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(24);
      doc.text('Cartas de citas creativas',W/2,80,{align:'center'});
      doc.setFontSize(12);doc.setFont('helvetica','normal');
      doc.text(`${DATE_IDEAS.length} ideas para citas · CitaFuego Shop`,W/2,95,{align:'center'});
      doc.addPage();doc.setTextColor(40,40,40);
      let y=30;
      DATE_IDEAS.forEach((idea,i)=>{
        if(y>H-20){doc.addPage();y=30;}
        doc.setFillColor(253,242,248);doc.roundedRect(M,y-8,W-M*2,20,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(157,23,77);
        doc.text(`${i+1}. ${idea}`,M+8,y);
        y+=26;
      });
      saveEditionPdf(doc, 'cartas-de-citas.pdf', edition);
      setNotice('Tarjetas descargadas (PDF).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{DATE_IDEAS.length} ideas de citas. Descarga el PDF imprimible.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar tarjetas PDF' : 'Descargar tarjetas PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
