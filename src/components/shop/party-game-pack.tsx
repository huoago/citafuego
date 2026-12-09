'use client';
import { freeAccess } from '@/lib/features/free-access';
import { saveEditionPdf, usePurchasedEdition } from './purchased-edition';
import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { wordSearch } from '@/lib/shop/party-puzzle';

// 10 real printable party games (original, family-friendly).
export const PARTY_GAMES: readonly { title: string; items: string[] }[] = [
  { title: 'Bingo de fiesta', items: ['Canta', 'Baila', 'Cuenta un chiste', 'Imita un animal', 'Cuenta un secreto divertido', 'Haz una mueca', 'Salta 3 veces', 'Aplaude con ritmo', 'Describe un objeto', 'Cuenta un trabalenguas', 'Haz una reverencia', 'Imita un famoso', 'Di un cumplido', 'Cuenta tu comida favorita', 'Haz una pose', 'Cuenta una meta'] },
  { title: 'Quién es más probable', items: ['llegar tarde', 'olvidar una cita', 'contar un secreto', 'cantar en público', 'perderse en la ciudad', 'reírse en el momento menos indicado', 'comer el último trozo', 'dormirse en una fiesta', 'planear un viaje espontáneo', 'enviar un mensaje al grupo equivocado', 'perder las llaves', 'pedir postre extra'] },
  { title: 'Qué elegirías', items: ['viajar al pasado o al futuro', 'hablar todos los idiomas o tocar todos los instrumentos', 'vivir en la playa o en la montaña', 'tener un superpoder de volar o ser invisible', 'comer solo dulce o solo salado por un año', 'tener un día extra cada semana o un mes extra cada año', 'ser famoso o ser rico', 'leer mentes o predecir el futuro'] },
  { title: 'Charadas (películas)', items: ['Titanic', 'El Rey León', 'Frozen', 'Star Wars', 'Harry Potter', 'Coco', 'Toy Story', 'Jurassic Park', 'La Sirenita', 'Rocky', 'Shrek', 'Encanto'] },
  { title: 'Dibuja la pista', items: ['Fiesta de cumpleaños', 'Arcoíris', 'Abejorro', 'Surf', 'Pizza', 'Biblioteca', 'Noche estrellada', 'Cine', 'Gol', 'Regalo sorpresa'] },
  { title: 'Dos verdades y una mentira', items: ['Escribe 3 datos sobre ti (2 verdaderos, 1 falso)', 'Los demás adivinan cuál es la mentira', 'Gana quien más mentiras descubra', 'Rota turnos', 'Prohibido revelar la mentira antes de tiempo', 'Vale exagerar un poco', 'Sin preguntas incómodas', 'Todos participan'] },
  { title: 'Sopa de letras (palabras de fiesta)', items: ['FIESTA', 'AMIGOS', 'MUSICA', 'BAILE', 'REGALO', 'GLOBOS', 'PASTEL', 'RISAS', 'JUEGOS', 'NOCHE'] },
  { title: 'Búsqueda del tesoro', items: ['algo rojo', 'un objeto redondo', 'algo con tu inicial', 'un libro', 'algo que brille', 'una foto', 'algo suave', 'un objeto de cocina', 'algo azul', 'un recuerdo', 'algo con números', 'una planta'] },
  { title: 'Memoria de fiesta', items: ['Observa 10 objetos durante 20 segundos', 'Cierra los ojos', 'Nombra todos los que recuerdes', 'Gana quien recuerde más', 'Dobla el reto con 15 objetos', 'Juega por equipos', 'Prohibido tomar nota', 'Repite si hay empate'] },
  { title: 'Karaoke improvisado', items: ['Elige una palabra al azar', 'Inventa una canción que la contenga', 'Canta una estrofa', 'Los demás hacen el coro', 'Vale inventar melodía', 'Sin juzgar la afinación', 'Graba si todos aceptan', 'Aplaude al final'] },
];

export function PartyGamePack(){
  const edition = usePurchasedEdition();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  function download(){
    setBusy(true);setNotice('');
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'});
      const W=210,M=20,H=297;
      doc.setFillColor(124,58,237);doc.rect(0,0,W,H,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(22);
      doc.text('Pack de juegos para fiestas',W/2,80,{align:'center'});
      doc.setFontSize(11);doc.setFont('helvetica','normal');
      doc.text(`${PARTY_GAMES.length} juegos imprimibles · CitaFuego Shop`,W/2,94,{align:'center'});
      const instructions = [
        'Completa los retos y marca cada casilla. Gana quien complete una fila, columna o diagonal.',
        'Lee un enunciado por turno. A la cuenta de tres, señala a quien elegirías.',
        'Por turnos, elige una opción y explica por qué. Compara las respuestas del grupo.',
        'Recorta las tarjetas. Por turnos, representa el título sin hablar durante 45 segundos.',
        'Recorta las pistas. Dibuja la tuya sin escribir letras. Tu equipo tiene un minuto para adivinar.',
        'Sigue las tarjetas para organizar turnos. Cada persona anota sus respuestas.',
        'Encuentra las palabras en horizontal, vertical o diagonal, en ambos sentidos.',
        'Marca un objeto al encontrarlo. Gana el equipo que complete más ítems en cinco minutos.',
        'Lee las reglas, muestra los objetos y recoge las listas al terminar el tiempo.',
        'Recorta las tarjetas y toma un reto al azar. Pasa el turno si prefieres no cantar.',
      ];
      PARTY_GAMES.forEach((game,index)=>{
        doc.addPage();
        doc.setFont('helvetica','bold');doc.setFontSize(20);doc.setTextColor(70,29,130);
        doc.text(game.title,M,30);
        doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(56,50,64);
        doc.text(doc.splitTextToSize(instructions[index],W-M*2),M,45);
        if (index === 6) {
          const {grid,answers}=wordSearch(game.items,edition ?? 'CitaFuego');
          grid.forEach((row,y)=>row.forEach((cell,x)=>{
            const px=M+15+x*10, py=65+y*10;
            doc.rect(px,py,10,10);
            doc.text(cell,px+5,py+6.5,{align:'center'});
          }));
          doc.text(game.items.join(' · '),W/2,220,{align:'center',maxWidth:W-M*2});
          doc.addPage();
          doc.setFontSize(16);doc.text('Solución · fila / columna',M,29);
          doc.setFontSize(11);
          answers.forEach(({word,x,y,dx,dy},i)=>doc.text(
            `${word}: (${y+1}, ${x+1}) > (${y+1+(word.length-1)*dy}, ${x+1+(word.length-1)*dx})`,M,44+i*10));
          return;
        }
        const columns = index === 0 ? 4 : 2;
        const cellWidth = (W-M*2)/columns;
        const cellHeight = index === 0 ? 32 : 26;
        game.items.forEach((item,i)=>{
          const x=M+(i%columns)*cellWidth, y=60+Math.floor(i/columns)*cellHeight;
          doc.setDrawColor(184,170,202);doc.roundedRect(x+1,y+1,cellWidth-2,cellHeight-2,2,2);
          const lines = doc.splitTextToSize(item,cellWidth-12) as string[];
          doc.text(lines,x+cellWidth/2,y+12-lines.length,{align:'center'});
        });
      });
      saveEditionPdf(doc, 'pack-juegos-fiesta.pdf', edition);
      setNotice('Pack descargado (PDF imprimible).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{PARTY_GAMES.length} juegos imprimibles reales. Descarga el pack completo en PDF.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':freeAccess || edition ? 'Descargar pack PDF' : 'Descargar pack PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
