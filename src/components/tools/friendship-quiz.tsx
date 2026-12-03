'use client';
import { useState } from 'react';
import { pickN } from '@/lib/tools/engine';

// Friendship quiz: two phases on one device.
// 1) The friend answers about themselves. 2) You guess their answers.
// 3) Compare -> a real score. Honest, local, no server.
type Q = { q: string; options: [string, string, string] };
const QUESTIONS: readonly Q[] = [
  { q: '¿Qué preferirías en un día libre?', options: ['Quedarte en casa', 'Salir a explorar', 'Ver a tus amigos'] },
  { q: '¿Cuál es tu comida ideal?', options: ['Pizza', 'Ceviche', 'Dulces'] },
  { q: '¿Qué música te anima?', options: ['Reggaetón', 'Rock', 'Baladas'] },
  { q: '¿Qué regalo te haría más ilusión?', options: ['Algo útil', 'Una experiencia', 'Algo sentimental'] },
  { q: '¿Cómo reaccionas ante un problema?', options: ['Lo hablas', 'Lo piensas solo', 'Buscas ayuda'] },
  { q: '¿Qué plan eliges un sábado?', options: ['Fiesta', 'Cine tranquilo', 'Deporte'] },
  { q: '¿Cuál es tu animal favorito?', options: ['Perro', 'Gato', 'Otro'] },
  { q: '¿Qué bebida pedirías?', options: ['Gaseosa', 'Jugo natural', 'Café'] },
  { q: '¿Qué te gusta más del verano?', options: ['La playa', 'Las fiestas', 'Dormir'] },
  { q: '¿Qué súper poder elegirías?', options: ['Volar', 'Ser invisible', 'Leer mentes'] },
  { q: '¿Qué película eliges?', options: ['Comedia', 'Acción', 'Romance'] },
  { q: '¿Cómo celebras tu cumpleaños?', options: ['Reunión grande', 'Cena íntima', 'Viaje'] },
  { q: '¿Qué red social usas más?', options: ['WhatsApp', 'TikTok', 'Instagram'] },
  { q: '¿Qué deporte te gusta?', options: ['Fútbol', 'Natación', 'Ninguno'] },
  { q: '¿Cuál es tu color favorito?', options: ['Azul', 'Rojo', 'Verde'] },
  { q: '¿Qué harías con dinero extra?', options: ['Ahorrar', 'Viajar', 'Regalos'] },
  { q: '¿Qué postre pides siempre?', options: ['Torta', 'Helado', 'Flan'] },
  { q: '¿Cómo es tu estilo?', options: ['Casual', 'Elegante', 'Deportivo'] },
  { q: '¿Qué te da más miedo?', options: ['Las alturas', 'Hablar en público', 'Los insectos'] },
  { q: '¿Qué lugar te encantaría visitar?', options: ['Machu Picchu', 'París', 'Tokio'] },
  { q: '¿Qué haces cuando estás triste?', options: ['Escuchas música', 'Hablas con alguien', 'Te distraes'] },
  { q: '¿Cuál es tu temporada favorita?', options: ['Verano', 'Invierno', 'Primavera'] },
  { q: '¿Qué serie verías en maratón?', options: ['Comedia', 'Drama', 'Suspenso'] },
  { q: '¿Qué talento tienes?', options: ['Cantar', 'Cocinar', 'Bailar'] },
  { q: '¿Cómo eres por la mañana?', options: ['Energético', 'Gruñón', 'Tranquilo'] },
  { q: '¿Qué te gusta coleccionar?', options: ['Fotos', 'Recuerdos', 'Nada'] },
  { q: '¿Qué comida nunca rechazas?', options: ['Pollo a la brasa', 'Sushi', 'Hamburguesa'] },
  { q: '¿Cómo te diviertes en casa?', options: ['Videojuegos', 'Películas', 'Cocinar'] },
  { q: '¿Cuál es tu frase típica?', options: ['"Ya fue"', '"En serio?"', '"Vamos"'] },
  { q: '¿Qué te gusta del trabajo/estudios?', options: ['Tus compañeros', 'Aprender', 'Los retos'] },
  { q: '¿Qué harías en una isla desierta?', options: ['Buscar comida', 'Hacer señales', 'Explorar'] },
  { q: '¿Cuál es tu hora favorita del día?', options: ['Mañana', 'Tarde', 'Noche'] },
  { q: '¿Qué app no dejas de usar?', options: ['Chat', 'Videos', 'Música'] },
  { q: '¿Cómo muestras cariño?', options: ['Con detalles', 'Con palabras', 'Con tiempo'] },
  { q: '¿Qué te gusta comprar?', options: ['Ropa', 'Tecnología', 'Comida'] },
  { q: '¿Qué plan de fin de semana prefieres?', options: ['Viaje corto', 'Quedarte', 'Salir de fiesta'] },
  { q: '¿Cómo es tu risa?', options: ['Escandalosa', 'Discreta', 'Contagiosa'] },
  { q: '¿Qué harías si ganas la lotería?', options: ['Viajar', 'Ayudar a tu familia', 'Emprender'] },
  { q: '¿Cuál es tu asignatura favorita?', options: ['Matemáticas', 'Arte', 'Historia'] },
  { q: '¿Qué te gusta del grupo?', options: ['Las risas', 'La confianza', 'Las aventuras'] },
  { q: '¿Cómo reaccionas a un cumplido?', options: ['Te sonrojas', 'Agradeces', 'Bromeas'] },
  { q: '¿Qué snack prefieres?', options: ['Papitas', 'Chocolate', 'Fruta'] },
  { q: '¿Qué te da más pereza?', options: ['Madrugar', 'Hacer filas', 'Limpiar'] },
  { q: '¿Cómo te organizas?', options: ['Con listas', 'De memoria', 'No te organizas'] },
  { q: '¿Qué idioma te interesa?', options: ['Inglés', 'Portugués', 'Chino'] },
  { q: '¿Cómo celebras la Navidad?', options: ['En familia', 'Con amigos', 'Viajando'] },
  { q: '¿Qué te inspira?', options: ['La música', 'La naturaleza', 'Las personas'] },
  { q: '¿Cuál es tu mayor cualidad?', options: ['Honestidad', 'Alegría', 'Perseverancia'] },
];

type Phase = 'setup' | 'friend' | 'guess' | 'result';

export function FriendshipQuiz(){
  const [phase,setPhase]=useState<Phase>('setup');
  const [qs,setQs]=useState<Q[]>([]);
  const [idx,setIdx]=useState(0);
  const [friend,setFriend]=useState<number[]>([]);
  const [guess,setGuess]=useState<number[]>([]);

  function start(n:number){setQs(pickN(QUESTIONS,n));setIdx(0);setFriend([]);setGuess([]);setPhase('friend');}
  function friendAnswer(i:number){setFriend(f=>[...f,i]);next('guess');}
  function guessAnswer(i:number){setGuess(g=>[...g,i]);next('result');}
  function next(t:Phase){if(idx+1>=qs.length)setPhase(t);else setIdx(v=>v+1);}

  if(phase==='setup')return <div className="giftPanel">
    <p>Dos fases en el mismo dispositivo: primero tu amigo responde sobre sí mismo; luego tú adivinas sus respuestas y comparan.</p>
    <div className="giftShareBar"><button className="ctaButton" onClick={()=>start(10)}>10 preguntas</button><button className="ctaButton" onClick={()=>start(20)}>20 preguntas</button></div>
    <p className="giftHint">{QUESTIONS.length} preguntas disponibles. Entretenimiento; no mide la lealtad ni la amistad real.</p>
  </div>;

  if(phase==='result'){
    let hits=0;for(let i=0;i<qs.length;i++)if(friend[i]===guess[i])hits++;
    const pct=Math.round((hits/Math.max(qs.length,1))*100);
    const msg=pct>=80?'¡Se conocen de verdad!':pct>=50?'Buena conexión, sigan compartiendo.':'Aún hay mucho por descubrir. ¡A conversar!';
    return <div className="giftPanel"><div className="giftSecretCard"><h2>{hits}/{qs.length} ({pct}%)</h2><p>{msg}</p></div>
    <button className="ctaButton" onClick={()=>setPhase('setup')}>Jugar de nuevo</button></div>;
  }

  const q=qs[idx];
  return <div className="giftPanel">
    <p className="giftHint">{phase==='friend'?'Tu amigo responde':'Ahora tú adivinas'} · Pregunta {idx+1} de {qs.length}</p>
    <h3>{q.q}</h3>
    <div className="giftShareBar">{q.options.map((o,i)=><button key={i} className="giftShareBtn" onClick={()=>phase==='friend'?friendAnswer(i):guessAnswer(i)}>{o}</button>)}</div>
  </div>;
}
