import assert from 'node:assert/strict';
import test from 'node:test';
import { peruAreaFromForm, peruDirectoryArea } from '../src/lib/peru-regions.ts';

test('onboarding uses real Peruvian provinces and optional districts', () => {
  for (const [department, province, district, city] of [
    ['15', '1501', '150122', 'Lima'],
    ['04', '0401', '040101', 'Arequipa'],
    ['08', '0801', '080101', 'Cusco'],
    ['13', '1301', '130101', 'Trujillo'],
  ]) {
    const area = peruDirectoryArea(department, province, district);
    assert.equal(area.city, city);
    assert.equal(area.district?.[0], district);
  }
  assert.equal(peruDirectoryArea('08', '0801').district, undefined);
});

test('onboarding area selection distinguishes no change from mismatched codes', () => {
  const form = new FormData();
  assert.equal(peruAreaFromForm(form), undefined);
  form.set('departamento', '08');
  form.set('provincia', '1501');
  form.set('ubigeo', '150122');
  assert.deepEqual(peruAreaFromForm(form), { department: '08', province: '1501', district: '150122' });
  assert.equal(peruDirectoryArea('08', '1501', '150122').province, undefined);
  assert.equal(peruDirectoryArea('08', '0801', '150122').district, undefined);
});
