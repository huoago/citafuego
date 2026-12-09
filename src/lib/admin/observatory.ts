import 'server-only';

export const observatoryRoles=['super_admin','finance','growth','analyst','content'] as const;
export type Currency='PEN'|'USD';
export type Daily={day:string;views:number;horoscope:number;users:number;units:number;paid:number;pen:number;usd:number};
export type Order={id:string;product_id:string;amount_minor:number;currency:Currency;provider:string;status:string;created_at:string};
export type ObservatoryData={
  at:string;
  timeline:Daily[];
  balances:Record<'today'|'week'|'month',Record<Currency,number>>;
  active:number;
  paidPen:number;
  paidUsd:number;
  funnels:{entries:number;productViews:number;cart:number;paid:number};
  sections:Record<string,number>;
  sources:Record<string,number>;
  products:{sku:string;name:string;units:number;views:number}[];
  feed:{at:string;kind:'order'|'view'|'signup';label:string;total:number}[];
  orders:Order[]|null;
};
export type ObservatoryRange={period:'today'|'week'|'month'|'custom';from:string;to:string};

const civilDate=/^\d{4}-\d{2}-\d{2}$/;
function time(value:string) {
  const tz=Date.parse(value+'T00:00:00Z');
  return civilDate.test(value)&&Number.isFinite(tz)&&new Date(tz).toISOString().slice(0,10)===value ? tz : NaN;
}
export function observatoryRange(period?:string,from?:string,to?:string):ObservatoryRange {
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Lima',dateStyle:'short'}).format(new Date());
  if(period==='custom'&&from&&to&&to<=today&&time(to)>=time(from)&&time(to)-time(from)<=89*86400000){
    return {period,from,to};
  }
  const duration=period==='today'?1:period==='month'?30:7;
  return {period:duration===1?'today':duration===30?'month':'week',
    from:new Date(time(today)-(duration-1)*86400000).toISOString().slice(0,10),to:today};
}
