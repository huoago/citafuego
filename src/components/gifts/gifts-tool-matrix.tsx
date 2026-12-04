'use client';

import { InterfaceTile } from '@/components/interface/tile';
import { useSiteLanguage } from '@/components/site-language';

// Gifts six-tool matrix on the home page (family-friendly, no adult links).
export function GiftsToolMatrix(){
  const tools=[
    ['gift',{es:'Amigo Secreto',en:'Secret Santa',pt:'Amigo secreto',zh:'秘密礼物交换'},'/gifts/amigo-secreto'],
    ['shuffle',{es:'Sorteador',en:'Name picker',pt:'Sorteador',zh:'随机抽签'},'/gifts/sorteador-de-nombres'],
    ['calendar',{es:'Calendario',en:'Calendar',pt:'Calendário',zh:'惊喜日历'},'/gifts/crear?tpl=advent_christmas_24'],
    ['wheel',{es:'Ruleta',en:'Wheel',pt:'Roleta',zh:'转盘'},'/gifts/ruleta-de-nombres'],
    ['mail',{es:'Tarjetas',en:'Cards',pt:'Cartões',zh:'贺卡'},'/gifts/tarjetas-navidenas'],
    ['cake',{es:'Cumpleaños',en:'Birthdays',pt:'Aniversários',zh:'生日礼盒'},'/gifts/crear?tpl=birthday_surprise_box'],
  ] as const;
  const language = useSiteLanguage();
  const label = {es:'Herramientas de regalos gratis', en:'Free gift tools', pt:'Ferramentas gratuitas para presentes', zh:'免费礼物工具'};
  return <section className="giftsToolMatrix" aria-label={label[language]} lang={language === 'zh' ? 'zh-Hans' : language}>
    <div className="interfaceTiles interfaceTilesCompact">
      {tools.map(([icon,name,href])=><InterfaceTile key={href} href={href} icon={icon} name={name[language]} />)}
    </div>
  </section>;
}
