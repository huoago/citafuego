import assert from 'node:assert/strict';
import test from 'node:test';
import { SunPosition } from 'astronomy-engine';
import { chineseZodiacDetails, lunarToGregorian } from '../src/lib/astro/bazi.ts';
import { offsetAtBirth } from '../src/lib/astro/birth-input.ts';
import { fengShuiReport, iChingReport, numerologyReport } from '../src/lib/astro/cultural-reports.ts';
import { hexagramFor, hexagrams, resolveLines } from '../src/lib/astro/iching.ts';
import { synastry } from '../src/lib/astro/natal-chart.ts';
import { astroProducts } from '../src/lib/astro/report-catalog.ts';
import { sampleReport } from '../src/lib/astro/sample-report.ts';
import { skyCalendar, solarReturn } from '../src/lib/astro/sky-calendar.ts';
import { drawLoveTarot } from '../src/lib/astro/tarot-reading.ts';

test('2027 dates agree with USNO lunar phase and Hong Kong Observatory lunar new year fixtures', () => {
  const calendar = skyCalendar(2027);
  const phase = calendar.find(e => e.title === 'Luna nueva' && e.date.getUTCMonth() === 1);
  assert.ok(phase && Math.abs(phase.date.getTime() - Date.parse('2027-02-06T15:56:00Z')) < 120_000);
  assert.ok(calendar.some(e => e.title === 'Eclipse solar total' && e.date.toISOString().startsWith('2027-08-02')));
  assert.equal(lunarToGregorian(2027, 1, 1, false), '2027-02-06');
  assert.equal(chineseZodiacDetails('2027-02-05').animal, 'Caballo');
  assert.equal(chineseZodiacDetails('2027-02-06').animal, 'Cabra');
  assert.equal(lunarToGregorian(2023, 2, 1, true), '2023-03-22');
  assert.throws(() => lunarToGregorian(2027, 1, 1, true));
});

test('solar returns match the recorded solar longitude across the January boundary', () => {
  const birth = new Date('2000-01-01T12:00:00Z');
  const result = solarReturn(2027, birth);
  assert.ok(result?.toISOString().startsWith('2027-01-01'));
  assert.ok(Math.abs(SunPosition(birth).elon - SunPosition(result!).elon) < 0.001);
});

test('time zone conversion resolves daylight saving and rejects nonexistent or repeated hours', () => {
  assert.equal(offsetAtBirth('2024-01-15', '12:00', 'America/New_York'), -300);
  assert.equal(offsetAtBirth('2024-07-15', '12:00', 'America/New_York'), -240);
  assert.throws(() => offsetAtBirth('2024-03-10', '02:30', 'America/New_York'), /no existió/);
  assert.throws(() => offsetAtBirth('2024-11-03', '01:30', 'America/New_York'), /repitió/);
});

test('King Wen matrix is bijective and moving lines flip from the bottom', () => {
  assert.equal(new Set(hexagrams.map(h => h.pattern)).size, 64);
  const throwResult = resolveLines([9, 7, 7, 7, 7, 7]);
  assert.equal(hexagramFor(throwResult.base).number, 1);
  assert.equal(hexagramFor(throwResult.changed).number, 44);
  assert.equal(iChingReport(throwResult).sections.length, 65);
  assert.equal(hexagramFor([1,0,1,0,1,0]).number, 63);
});

test('synastry uses both charts, tarot does not repeat and Bagua sector boundaries are explicit', () => {
  const data = { date:'2000-01-01', time:'12:00', offset:0 };
  const charts = synastry(data, data);
  assert.equal(charts.aspects.filter(a => a.first === a.second && a.orb === 0).length, 10);
  assert.equal(new Set(drawLoveTarot().map(card => card.card.id)).size, 3);
  assert.match(fengShuiReport(22.49, 'Sala').sections[0].lines[0], /^Norte/);
  assert.match(fengShuiReport(22.5, 'Sala').sections[0].lines[0], /^Noreste/);
  assert.match(numerologyReport('1990-01-01', 'José').sections[0].lines[2], /JOSE/);
});

test('all thirteen store reports produce actual example data using the calculation engines', () => {
  const products = Object.keys(astroProducts) as (keyof typeof astroProducts)[];
  assert.equal(products.length, 13);
  for (const sku of products) {
    const { report } = sampleReport(sku);
    assert.ok(report.sections.length > 0, sku);
    assert.ok(report.sections.every(section => section.title && section.lines.length), sku);
  }
});
