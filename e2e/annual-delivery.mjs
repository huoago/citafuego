// Run only against a local Next build compiled with NEXT_PUBLIC_CITAFUEGO_SHOP_SALES=true
// and NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:39999. No provider, live DB or real order.
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {PDFDocument} from 'pdf-lib';

const order=randomUUID(),owner=randomUUID(),id=randomUUID(),sku='ASTRO_YEAR_REPORT';
let record=null,writes=0,revoked=false;
const db=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  let payload='';
  for await(const part of req)payload+=part;
  const input=payload?JSON.parse(payload):{};
  function reply(data,status=200){
    res.writeHead(status,{'content-type':'application/json'});
    res.end(JSON.stringify(data));
  }
  if(path==='/rest/v1/rpc/shop_get_order_status'){
    if(input.p_order!==order||input.p_session!==owner)return reply(null);
    return reply(revoked?{status:'refunded',entitlements:[]}:{status:'captured',entitlements:[sku]});
  }
  if(path==='/rest/v1/shop_entitlements')return reply(revoked?[]:[{id,sku}]);
  if(path==='/rest/v1/shop_issued_reports'){
    if(req.method==='POST'){
      if(input.entitlement_id!==id || revoked)return reply({},403);
      if(record)return reply([]);
      record=input;writes++;
    }
    return reply(record?[record]:[]);
  }
  return reply({},404);
});
const base='http://localhost:3001';
const request=(args,session=owner)=>fetch(base+'/shop/report/'+sku,{
  method:'POST',redirect:'error',headers:{Origin:base,'Content-Type':'application/json',Cookie:'cf_shop_buyer='+session},
  body:JSON.stringify({order,...args})
});
await new Promise(resolve=>db.listen(39999,'127.0.0.1',resolve));
try{
  const config=await (await fetch(base+'/api/shop/checkout/config')).json();
  assert.ok(config.free===false&&config.configured===false);
  assert.equal((await request({download:true},randomUUID())).status,403);
  assert.equal((await request({existing:true})).status,409);
  assert.equal((await request({fields:{sign:'99'}})).status,422);
  assert.equal(writes,0);
  const first=await request({fields:{sign:'4'}});
  assert.equal(first.status,200);
  const issued=await first.json();
  assert.equal(writes,1);
  assert.equal(issued.edition,'CF-S-'+id.replaceAll('-','').toUpperCase());
  const download=await request({download:true});
  assert.equal(download.status,200);
  assert.match(download.headers.get('cache-control'),/no-store/);
  const bytes=Buffer.from(await download.arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'),issued.sha256);
  const pdf=await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(),6);
  assert.equal(pdf.getSubject(),issued.edition);
  const again=await request({download:true,fields:{sign:'5'}});
  assert.ok(bytes.equals(Buffer.from(await again.arrayBuffer())));
  assert.equal(writes,1);
  assert.equal((await request({download:true},randomUUID())).status,403);
  const original=record.pdf_base64;
  record.pdf_base64='invalid';
  assert.equal((await request({download:true})).status,503);
  record.pdf_base64=original;
  revoked=true;
  assert.equal((await request({download:true})).status,403);
  assert.equal((await request({existing:true})).status,403);
  console.log('Local simulated rights only. Single issue, 6 pages, exact redownload, integrity protection, wrong buyer and revocation passed.');
}finally{db.closeAllConnections();db.close()}
