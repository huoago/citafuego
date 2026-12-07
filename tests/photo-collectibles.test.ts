import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {buildPaidReport,previewPaidReport} from '../src/lib/astro/paid-report.ts';
import {faceProportions} from '../src/lib/astro/photo-comparison.ts';
import {editionNumber,parseEditionNumber} from '../src/lib/shop/edition-number.ts';

test('portrait ratios use the relative position of manually selected contours and reject invalid marks',()=>{
  assert.deepEqual(faceProportions([100,300,500,900]),[25,25,50]);
  assert.deepEqual(faceProportions([200,300,400,600]),[25,25,50]);
  assert.equal(faceProportions([100,500,300,900]),null);
  assert.equal(faceProportions([100,105,900,950]),null);
  assert.throws(()=>buildPaidReport('ASTRO_FACE_COMPARISON',{a:'200,300,400,600',b:'40,5,10,5'}));
});

test('photo reports serialize observations only and limit the unpaid excerpt',()=>{
  const face=buildPaidReport('ASTRO_FACE_COMPARISON',{a:'100,300,500,900',b:'150,400,550,900'});
  const palm=buildPaidReport('ASTRO_PALM_COMPARISON',{a:'1,1,2,0,4',b:'2,1,1,4,0'});
  assert.match(face.report.sections[1].lines[0],/25.0 %.*33.3 %/);
  assert.match(palm.report.sections[0].lines[0],/^3 de 5/);
  for(const result of [face,palm]) {
    assert.ok(result.report.sections.length>=5);
    assert.equal(previewPaidReport(result).sections[0].lines.length,1);
    assert.doesNotMatch(JSON.stringify(result),/base64|data:image/);
  }
  assert.throws(()=>buildPaidReport('ASTRO_PALM_COMPARISON',{a:'0,0,0,0,0',b:'1,1,1,1,1'}));
});

test('shop and gift verification resolves the full unique ID without accepting malformed numbers',()=>{
  const id='a4c3af8f-74f4-4ff6-b7c7-0cef9c4eab3c';
  for(const channel of ['S','G'] as const) assert.deepEqual(parseEditionNumber(editionNumber(channel,id)),{channel,id});
  assert.equal(parseEditionNumber('CF-S-'+id),null);
  assert.equal(parseEditionNumber('CF-X-'+id.replaceAll('-','')),null);
});

test('paid report snapshots are unique and readable only through the service role',()=>{
  const sql=readFileSync('supabase/migrations/20261207030000_photo_reports_collectible_editions.sql','utf8');
  assert.match(sql,/entitlement_id uuid primary key references public.shop_entitlements/);
  assert.match(sql,/pdf_sha256 text not null unique/);
  assert.match(sql,/grant select,insert on public.shop_issued_reports to service_role/);
  assert.match(sql,/revoke all on public.shop_issued_reports from public,anon,authenticated/);
});
