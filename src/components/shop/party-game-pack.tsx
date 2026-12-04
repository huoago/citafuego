'use client';
import { useState } from 'react';
import { jsPDF } from 'jspdf';

// 10 real printable party games (original, family-friendly).
export const PARTY_GAMES: readonly { title: string; items: string[] }[] = [
  { title: 'Bingo de fiesta', items: ['Canta', 'Baila', 'Cuenta un chiste', 'Imita un animal', 'Cuenta un secreto divertido', 'Haz una mueca', 'Salta 3 veces', 'Aplaude con ritmo', 'Describe un objeto', 'Cuenta un trabalenguas', 'Haz una reverencia', 'Imita un famoso', 'Di un cumplido', 'Cuenta tu comida favorita', 'Haz una pose', 'Cuenta una meta'] },
  { title: 'Quién es más probable', items: ['llegar tarde', 'olvidar una cita', 'contar un secreto', 'cantar en público', 'perderse en la ciudad', 'reírse en el momento menos indicado', 'comer el último trozo', 'dormirse en una fiesta', 'planear un viaje espontáneo', 'enviar un mensaje al grupo equivocado', 'perder las llaves', 'pedir postre extra'] },
  { title: 'Qué elegirías', items: ['viajar al pasado o al futuro', 'hablar todos los idiomas o tocar todos los instrumentos', 'vivir en la playa o en la montaña', 'tener un superpoder de volar o ser invisible', 'comer solo dulce o solo salado por un año', 'tener un día extra cada semana o un mes extra cada año', 'ser famoso o ser rico', 'leer mentes o predecir el futuro'] },
  { title: 'Charadas (películas)', items: ['Titanic', 'El Rey León', 'Frozen', 'Star Wars', 'Harry Potter', 'Coco', 'Toy Story', 'Jurassic Park', 'La Sirenita', 'Rocky', 'Shrek', 'Encanto'] },
  { title: 'Adivina el emoji', items: ['🎂🎈 = cumpleaños', '🌧️🌈 = después de la tormenta', '🐝💨 = abejorro veloz', '🌊🏄 = surf', '🍕😋 = pizza rica', '📚🧠 = estudiar', '🌙⭐ = noche estrellada', '🎬🍿 = cine', '⚽🥅 = gol', '🎁💝 = regalo con amor'] },
  { title: 'Dos verdades y una mentira', items: ['Escribe 3 datos sobre ti (2 verdaderos, 1 falso)', 'Los demás adivinan cuál es la mentira', 'Gana quien más mentiras descubra', 'Rota turnos', 'Prohibido revelar la mentira antes de tiempo', 'Vale exagerar un poco', 'Sin preguntas incómodas', 'Todos participan'] },
  { title: 'Sopa de letras (palabras de fiesta)', items: ['FIESTA', 'AMIGOS', 'MUSICA', 'BAILE', 'REGALO', 'GLOBOS', 'PASTEL', 'RISAS', 'JUEGOS', 'NOCHE'] },
  { title: 'Búsqueda del tesoro', items: ['algo rojo', 'un objeto redondo', 'algo con tu inicial', 'un libro', 'algo que brille', 'una foto', 'algo suave', 'un objeto de cocina', 'algo azul', 'un recuerdo', 'algo con números', 'una planta'] },
  { title: 'Memoria de fiesta', items: ['Observa 10 objetos durante 20 segundos', 'Cierra los ojos', 'Nombra todos los que recuerdes', 'Gana quien recuerde más', 'Dobla el reto con 15 objetos', 'Juega por equipos', 'Prohibido tomar nota', 'Repite si hay empate'] },
  { title: 'Karaoke improvisado', items: ['Elige una palabra al azar', 'Inventa una canción que la contenga', 'Canta una estrofa', 'Los demás hacen el coro', 'Vale inventar melodía', 'Sin juzgar la afinación', 'Graba si todos aceptan', 'Aplaude al final'] },
];

export function PartyGamePack(){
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
      doc.addPage();doc.setTextColor(30,30,30);
      let y=25;
      PARTY_GAMES.forEach((g)=>{
        if(y>H-40){doc.addPage();y=25;}
        doc.setFillColor(243,232,255);doc.roundedRect(M,y-10,W-M*2,34,3,3,'F');
        doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(91,33,182);
        doc.text(g.title,M+8,y+2);
        doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(60,60,60);
        const line=doc.splitTextToSize(g.items.join(' · '),W-M*2-16);
        doc.text(line.slice(0,2),M+8,y+12);
        y+=40;
      });
      doc.save('pack-juegos-fiesta.pdf');
      setNotice('Pack descargado (PDF imprimible).');
    }catch(e){setNotice('Error: '+String((e as Error).message));}
    finally{setBusy(false);}
  }
  return <div className="giftPanel">
    <p>{PARTY_GAMES.length} juegos imprimibles reales. Descarga el pack completo en PDF.</p>
    <button className="ctaButton" disabled={busy} onClick={download}>{busy?'Generando…':'Descargar pack PDF (muestra)'}</button>
    {notice?<p className="giftHint">{notice}</p>:null}
  </div>;
}
