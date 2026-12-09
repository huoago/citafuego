export const holidayDuration = 18;

export const holidayStages = [
  { at:0, preview:1.9, title:'El portal', code:'portal.open()', detail:'Cruza el anillo de luz.' },
  { at:3.2, preview:5.6, title:'El regalo', code:'gift.unbox()', detail:'Un regalo se abre y sus luces forman el árbol.' },
  { at:6.8, preview:8.34, title:'Los cristales', code:'crystals.reassemble()', detail:'Los fragmentos vuelven a reunirse.' },
  { at:10.5, preview:13.54, title:'La cinta', code:'ribbon.spiral()', detail:'Una cinta de luz sube por el árbol.' },
  { at:14.2, preview:17.8, title:'El deseo', code:'heart.sendWish()', detail:'Un corazón ilumina la estrella final.' },
] as const;

export const clamp=(value:number)=>Math.min(1,Math.max(0,value));
export const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
export function ease(value:number,from:number,to:number) {
  const t=clamp((value-from)/(to-from));
  return t*t*(3-2*t);
}

export function holidayStage(seconds:number) {
  return holidayStages.findLastIndex(stage=>seconds>=stage.at);
}
