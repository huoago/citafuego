import assert from 'node:assert/strict';
import test from 'node:test';
import { astroProducts,type AstroProduct } from '../src/lib/astro/report-catalog.ts';
import { buildPaidReport,previewPaidReport,newTarotFields } from '../src/lib/astro/paid-report.ts';
import { buildAstroPdf } from '../src/lib/astro/report-pdf.ts';
import { sampleReport } from '../src/lib/astro/sample-report.ts';
import { SHOP_PRODUCTS } from '../src/lib/shop/catalog.ts';

test('every report is in the shop and its public sample exposes one excerpt only',()=>{
  for(const sku of Object.keys(astroProducts) as AstroProduct[]) {
    assert.ok(SHOP_PRODUCTS.some(p=>p.sku===sku && p.slug===astroProducts[sku].slug && p.priceMinor>0),sku);
    const product=sampleReport(sku);
    const preview=previewPaidReport(product);
    assert.equal(preview.sections.length,1,sku);
    assert.equal(preview.sections[0].lines.length,1,sku);
    assert.ok(!Object.hasOwn(preview,'wheel'),sku);
  }
});

test('the protected report has the full reading and numbered PDF output',async()=>{
  const full=buildPaidReport('ASTRO_ICHING_BOOK',{lines:'9,7,7,7,7,7'});
  assert.equal(full.report.sections.length,65);
  assert.equal(previewPaidReport(full).sections.length,1);
  const number='CF-S-9CCB739A8CD540CAAF53000000000001';
  const bytes=Buffer.from(await buildAstroPdf(full.report.title,full.report.subtitle,full.report.sections,{edition:number}));
  assert.ok(bytes.subarray(0,5).equals(Buffer.from('%PDF-')));
  assert.ok(bytes.includes(Buffer.from(number)));
  const draw=newTarotFields();
  assert.equal(buildPaidReport('ASTRO_TAROT_REPORT',draw).report.sections.length,4);
  assert.throws(()=>buildPaidReport('ASTRO_TAROT_REPORT',{cards:'1,1,1',directions:'0,1,1'}));
});

test('annual PDF covers four quarters for every sign and keeps the buyer edition separate',async()=>{
  const { PDFDocument }=await import('pdf-lib');
  for(let i=0;i<12;i++){
    const item=buildPaidReport('ASTRO_YEAR_REPORT',{sign:String(i)});
    const {title,subtitle,sections}=item.report;
    const pdf=await PDFDocument.load(await buildAstroPdf(title,subtitle,sections));
    assert.equal(pdf.getPageCount(),5);
    assert.equal(previewPaidReport(item).sections.length,1);
  }
  const {title,subtitle,sections}=sampleReport('ASTRO_YEAR_REPORT').report;
  const edition='CF-S-TEST-ONLY';
  const numbered=await PDFDocument.load(await buildAstroPdf(title,subtitle,sections,{edition}));
  assert.equal(numbered.getSubject(),edition);
  assert.equal(numbered.getPageCount(),6);
});
