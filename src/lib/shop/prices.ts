export type DigitalQuote={baseMinor:number;amountMinor:number;active:boolean};
export type DigitalPrices=Record<string,DigitalQuote>;

export const minimumDigitalPrice=500;

export function readPenInput(value:FormDataEntryValue|null) {
  if(typeof value!=='string' || !/^\d{1,5}(?:[.,]\d{1,2})?$/.test(value.trim())) return null;
  const [whole,decimal='']=value.trim().replace(',','.').split('.');
  return Number(whole)*100+Number(decimal.padEnd(2,'0'));
}

export function asLimaInput(value:string|null) {
  if(!value) return '';
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'})
    .format(new Date(value)).replace(' ','T');
}

export function asLimaTimestamp(value:FormDataEntryValue|null) {
  if(typeof value!=='string' || !value.trim()) return null;
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw Error('invalid_date');
  const stamp=new Date(value+'-05:00');
  if(!Number.isFinite(stamp.getTime()) || asLimaInput(stamp.toISOString())!==value) throw Error('invalid_date');
  return stamp.toISOString();
}
