import Link from 'next/link';

// Gifts six-tool matrix on the home page (family-friendly, no adult links).
export function GiftsToolMatrix(){
  const tools=[
    ['🎁','Amigo Secreto','Sorteo secreto de regalos','/gifts/amigo-secreto'],
    ['🎲','Sorteador','Saca nombres al azar','/gifts/sorteador-de-nombres'],
    ['🎄','Adviento','24 mensajes secretos','/gifts/crear?tpl=advent_christmas_24'],
    ['🎡','Ruleta','Gira y descubre el ganador','/gifts/ruleta-de-nombres'],
    ['💌','Tarjetas','Crea tarjetas navideñas','/gifts/tarjetas-navidenas'],
    ['🎂','Cumpleaños','Caja sorpresa de mensajes','/gifts/crear?tpl=birthday_surprise_box'],
  ] as const;
  return <section className="giftsToolMatrix" aria-label="Herramientas de regalos gratis">
    <p className="eyebrow">🎁 CitaFuego Gifts · Gratis. Sin registro. Sin descargar aplicaciones.</p>
    <div className="giftsToolGrid">
      {tools.map(([emoji,name,desc,href])=><Link key={name} className="giftsToolCard" href={href}><span>{emoji}</span><strong>{name}</strong><small>{desc}</small></Link>)}
    </div>
  </section>;
}
