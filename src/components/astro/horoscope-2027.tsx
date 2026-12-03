'use client';
import { useState } from 'react';
import { ZODIAC } from '@/lib/tools/engine';

// Deterministic 2027 annual themes per sign (original cultural/entertainment content).
const YEAR2027: Record<string, { theme: string; growth: string; reflect: string }> = {
  Aries: { theme: 'Un año para liderar con calma', growth: 'Canaliza tu energía en proyectos propios.', reflect: '¿Qué quieres iniciar este año?' },
  Tauro: { theme: 'Estabilidad con nuevos sabores', growth: 'Abre espacio a un cambio pequeño pero real.', reflect: '¿Qué hábito quieres construir?' },
  'Géminis': { theme: 'Comunicación que construye puentes', growth: 'Escucha tanto como hablas.', reflect: '¿Con quién quieres reconectar?' },
  'Cáncer': { theme: 'Cuidar y cuidarte', growth: 'Pon límites amorosos a tu tiempo.', reflect: '¿Qué necesitas soltar?' },
  Leo: { theme: 'Brillar sin apagar a otros', growth: 'Comparte el protagonismo.', reflect: '¿A quién quieres impulsar?' },
  Virgo: { theme: 'Orden con flexibilidad', growth: 'Suelta el perfeccionismo que no suma.', reflect: '¿Qué puedes delegar?' },
  Libra: { theme: 'Equilibrio entre dar y recibir', growth: 'Toma una decisión que has postergado.', reflect: '¿Qué relación quieres equilibrar?' },
  Escorpio: { theme: 'Transformación consciente', growth: 'Convierte una dificultad en aprendizaje.', reflect: '¿Qué quieres transformar?' },
  Sagitario: { theme: 'Expansión con rumbo', growth: 'Elige una meta y da el primer paso.', reflect: '¿Qué aventura te llama?' },
  Capricornio: { theme: 'Cimientos sólidos y ambición sana', growth: 'Avanza sin sacrificar tu descanso.', reflect: '¿Qué meta a largo plazo priorizas?' },
  Acuario: { theme: 'Ideas que se vuelven realidad', growth: 'Baja una idea grande a pasos concretos.', reflect: '¿Qué cambio quieres impulsar?' },
  Piscis: { theme: 'Intuición con acción', growth: 'Da forma a un sueño con un plan simple.', reflect: '¿Qué sueño quieres materializar?' },
};

export function Horoscope2027(){
  const [sign,setSign]=useState('');
  const data = sign ? YEAR2027[sign] : null;
  const z = ZODIAC.find((x)=>x.name===sign);
  return <div className="giftPanel">
    <label>Elige tu signo<select value={sign} onChange={e=>setSign(e.target.value)}><option value="">…</option>{ZODIAC.map(x=><option key={x.name} value={x.name}>{x.emoji} {x.name}</option>)}</select></label>
    {data&&z?<div className="giftSecretCard">
      <h2>{z.emoji} {z.name} · 2027</h2>
      <p><strong>{data.theme}</strong></p>
      <p>{data.growth}</p>
      <p className="giftHint">Reflexión: {data.reflect}</p>
      <p className="giftHint">Elemento: {z.element}. Entretenimiento y autorreflexión; no es predicción científica.</p>
    </div>:null}
  </div>;
}
