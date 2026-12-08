import assert from 'node:assert/strict';
import test from 'node:test';
import { ageDeclarationDestination } from '../src/lib/age-declaration.ts';

test('age confirmation keeps the requested profile or directory filters', () => {
  assert.equal(ageDeclarationDestination('/perfil/cuenta'), '/perfil/cuenta');
  assert.equal(ageDeclarationDestination('/explorar?distrito=Miraflores&orden=newest'), '/explorar?distrito=Miraflores&orden=newest');
});

test('age confirmation only returns to same-site presentation pages', () => {
  for (const target of [null, 'https://example.test', '//example.test', '/\\example.test', '/.//example.test', '/api/access/age', '/auth/google']) {
    assert.equal(ageDeclarationDestination(target), '/explorar');
  }
});
