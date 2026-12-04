import { InterfaceTile } from '@/components/interface/tile';

// Gifts six-tool matrix on the home page (family-friendly, no adult links).
export function GiftsToolMatrix(){
  const tools=[
    ['gift','Amigo Secreto','/gifts/amigo-secreto'],
    ['shuffle','Sorteador','/gifts/sorteador-de-nombres'],
    ['calendar','Calendario','/gifts/crear?tpl=advent_christmas_24'],
    ['wheel','Ruleta','/gifts/ruleta-de-nombres'],
    ['mail','Tarjetas','/gifts/tarjetas-navidenas'],
    ['cake','Cumpleaños','/gifts/crear?tpl=birthday_surprise_box'],
  ] as const;
  return <section className="giftsToolMatrix" aria-label="Herramientas de regalos gratis">
    <div className="interfaceTiles interfaceTilesCompact">
      {tools.map(([icon,name,href])=><InterfaceTile key={href} href={href} icon={icon} name={name} />)}
    </div>
  </section>;
}
