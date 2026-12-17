// This is a structural check only. It cannot certify SUNAT registration or merchant approval.
export function operatorCheck(raw:unknown){
  const fields=raw && typeof raw==='object'?raw as Record<string,unknown>:{};
  function field(name:string){
    const v=fields[name];
    return typeof v==='string'?v.trim():'';
  }
  const ruc=field('ruc');
  const weights=[5,4,3,2,7,6,5,4,3,2];
  const check=(11-weights.reduce((sum,w,i)=>sum+w*Number(ruc[i]),0)%11)%10;
  const email=(k:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field(k));
  return {
    published:fields.published===true && Boolean(field('legalName') && field('address')),
    checksum:/^\d{11}$/.test(ruc) && check===Number(ruc[10]),
    support:email('supportEmail'),claims:email('claimsEmail'),privacy:email('privacyEmail'),
  };
}
