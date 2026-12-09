import assert from 'node:assert/strict';
import test from 'node:test';
import { age, anniversary, cryptoIndex, daysBetween, makeGroups } from '../src/lib/tools/engine.ts';
import { makePlannerPdf } from '../src/lib/shop/planner-document.ts';

test('civil date calculators count calendar days across daylight saving and recognize a birthday throughout the day', () => {
  const priorZone = process.env.TZ;
  process.env.TZ = 'America/New_York';
  try {
    assert.equal(daysBetween(new Date(2026, 2, 7, 12), new Date(2026, 2, 10, 12)), 3);
    assert.deepEqual(age(new Date(2000, 1, 29), new Date(2026, 1, 28, 18)), { years: 26, daysToNext: 0 });
    const next = anniversary(new Date(2020, 1, 29), new Date(2026, 1, 27, 18));
    assert.equal(next.years, 5);
    assert.equal(next.daysToNext, 1);
    assert.equal(next.nextDate.getDate(), 28);
  } finally {
    if (priorZone === undefined) delete process.env.TZ;
    else process.env.TZ = priorZone;
  }
});

test('random tools validate integer intervals and preserve every participant', () => {
  for (const limit of [0, 2.5, Infinity, 2 ** 32 + 1]) assert.throws(() => cryptoIndex(limit), /range/);
  for (const limit of [1, 7, 2 ** 32]) {
    const sample = cryptoIndex(limit);
    assert.ok(Number.isInteger(sample) && sample >= 0 && sample < limit);
  }
  assert.deepEqual(makeGroups(['A', 'B'], { mode: 'size', value: 0.5 }), { error: 'cantidad_invalida' });
  const result = makeGroups(['A', 'B', 'C'], { mode: 'count', value: 2 });
  assert.ok('groups' in result);
  assert.deepEqual(result.groups.flat().sort(), ['A', 'B', 'C']);
});

test('A4 planner samples expose one month and fulfilled products include the full calendar', () => {
  assert.equal(makePlannerPdf({ year: 2028, calendar: false, sample: true }).getNumberOfPages(), 1);
  assert.equal(makePlannerPdf({ year: 2028, calendar: true }).getNumberOfPages(), 13);
  assert.equal(makePlannerPdf({ year: 2028, calendar: false }).getNumberOfPages(), 14);
});
