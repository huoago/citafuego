// Run only against a local sales-mode build with NO configured providers.
import assert from 'node:assert/strict';
import { LAUNCH_SKUS } from '../src/lib/shop/launch-catalog.ts';
import { SHOP_PRODUCTS } from '../src/lib/shop/catalog.ts';
const base='http://localhost:3001';
const config=await (await fetch(base+'/api/shop/checkout/config')).json();
assert.equal(config.free,false);
assert.equal(config.configured,false);
assert.deepEqual(config.saleSkus,[]);
const post=(path,body)=>fetch(base+path,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)});
for(const sku of LAUNCH_SKUS){
  const {slug}=SHOP_PRODUCTS.find(p=>p.sku===sku);
  const detail=await fetch(base+'/shop/'+slug);
  assert.equal(detail.status,200);
  assert.doesNotMatch(await detail.text(),/href="\/shop\/checkout|Comprar ahora|Añadir al carrito/);
  const download=await fetch(base+'/shop/'+slug+'/descarga?orden=00000000-0000-4000-8000-000000000001');
  assert.equal(download.status,200);
  assert.match(await download.text(),/Consulta la orden/);
  if(sku.startsWith('ASTRO_')){
    const result=await post('/shop/report/'+sku,{download:true});
    assert.equal(result.status,403);
    assert.equal((await result.json()).error,'payment_required');
  }
}
for(const provider of ['paypal','mercadopago','create-payment']){
  const res=await post('/api/shop/checkout/'+provider,{});
  assert.ok([400,503].includes(res.status),provider+' unexpected response '+res.status);
}
const result=await post('/shop/report/ASTRO_YEAR_REPORT',{fields:{sign:'1'}});
assert.equal(result.status,200);
const data=await result.json();
assert.equal(data.report.sections.length,1);
assert.equal(data.canBuy,false);
console.log('No checkout for unconfigured channels. 12 protected download routes, 3 full PDF denials and one partial preview verified.');
