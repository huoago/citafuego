export type Currency = 'PEN' | 'USD';
export type BusinessCategory = 'digital-gift' | 'cultural-report' | 'ai-content' | 'profile-boost';
export type Channel = 'mercadopago' | 'paypal' | 'dlocal-go' | 'yape-empresa' | 'culqi' | 'izipay';
export type Method = 'yape' | 'card' | 'balance' | 'local-transfer' | 'cash';

export const paymentChannels = [
  {id:'mercadopago',name:'Mercado Pago',url:'https://www.mercadopago.com.pe/developers/panel/app'},
  {id:'paypal',name:'PayPal Business',url:'https://developer.paypal.com/dashboard/'},
  {id:'dlocal-go',name:'dLocal Go',url:'https://dashboard.dlocalgo.com/'},
  {id:'yape-empresa',name:'Yape Empresa',url:'https://empresas.yape.com.pe/'},
  {id:'culqi',name:'CulqiOnline',url:'https://culqi.com/productos/online-pasarela-de-pagos/'},
  {id:'izipay',name:'Izipay Online',url:'https://www.izipay.pe/izipay-online/'},
] as const;

export type FeeTerms = {basisPoints:number;fixedMinor:number;taxBps:number;currency:Currency;source:string};
export type AuthorizedOffer = {
  provider:Channel; method:Method; currency:Currency; countries:readonly string[]; categories:readonly BusinessCategory[];
  minimumMinor:number; liveApproved:boolean; credentialsReady:boolean; verifiedPaymentAndDelivery:boolean;
  automatic:boolean; verifiedFees:FeeTerms|null;
};

export function estimateFee(amountMinor:number, terms:FeeTerms) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > 100_000_000
    || ![terms.basisPoints,terms.fixedMinor,terms.taxBps].every(value=>Number.isSafeInteger(value) && value>=0)
    || terms.basisPoints>10_000 || terms.fixedMinor>100_000_000 || terms.taxBps>10_000) return null;
  return Math.round((amountMinor*terms.basisPoints+terms.fixedMinor*10000)*(10000+terms.taxBps)/100_000_000);
}

export function eligiblePaymentOffers(offers:readonly AuthorizedOffer[], order:{country:string;currency:Currency;category:BusinessCategory;amountMinor:number}) {
  return offers.flatMap(offer=>{
    if (!offer.liveApproved || !offer.credentialsReady || !offer.verifiedPaymentAndDelivery || !offer.automatic || !offer.verifiedFees
      || offer.currency!==order.currency || offer.verifiedFees.currency!==order.currency
      || !offer.countries.includes(order.country) || !offer.categories.includes(order.category)
      || !Number.isSafeInteger(offer.minimumMinor) || offer.minimumMinor < 1 || order.amountMinor < offer.minimumMinor) return [];
    const feeMinor=estimateFee(order.amountMinor,offer.verifiedFees);
    return feeMinor!==null && feeMinor < order.amountMinor ? [{provider:offer.provider,method:offer.method,feeMinor}] : [];
  }).sort((a,b)=>a.feeMinor-b.feeMinor);
}

// User-supplied card/Yape quote and published QR tariff. Neither is a checkout authorization.
export const priceScenarios = [50,100,199,299,399,499,699,999,1999] as const;
export const comparisonFees = [
  {basisPoints:349,fixedMinor:100,taxBps:0,currency:'PEN',source:'Tarifa mostrada por el titular, IGV sin confirmar'},
  {basisPoints:349,fixedMinor:100,taxBps:1800,currency:'PEN',source:'Escenario si se añade IGV de 18 % a la comisión'},
  {basisPoints:295,fixedMinor:0,taxBps:0,currency:'PEN',source:'Yape Empresa · QR y cobros admitidos, 2,95 % sobre lo recaudado al día'},
] as const satisfies readonly FeeTerms[];
