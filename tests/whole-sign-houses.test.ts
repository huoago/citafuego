import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateNatalChart } from '../src/lib/astro/natal-chart.ts';
import { buildPaidReport } from '../src/lib/astro/paid-report.ts';
import { sampleReport } from '../src/lib/astro/sample-report.ts';
import { wholeSignLabel, wholeSignExplanation } from '../src/lib/astro/disclosures.ts';

const lima = { date:'2000-01-01', time:'07:00', offset:-300, latitude:-12.0464, longitude:-77.0428 };

test('Whole Sign puts both planets in the Ascendant sign in house one independent of degree', () => {
  const chart = calculateNatalChart(lima);
  assert.equal(chart.ascendant.sign, 'Capricornio');
  const planets = chart.positions.filter(planet => planet.sign === 'Capricornio');
  assert.deepEqual(planets.map(({name, house}) => [name, house]), [['Sol', 1], ['Mercurio', 1]]);
  assert.notEqual(planets[0].degrees, planets[1].degrees);
});

test('Whole Sign wraps from the last zodiac sign to Aries and preserves houses for all planets', () => {
  const chart = calculateNatalChart(lima);
  assert.deepEqual(chart.positions.map(planet => planet.house), [1, 11, 1, 12, 2, 4, 5, 2, 2, 12]);
  const ariesRising = calculateNatalChart({ ...lima, time:'12:25' });
  assert.equal(ariesRising.ascendant.sign, 'Aries');
  assert.deepEqual(ariesRising.positions.map(planet => planet.house), [10, 8, 10, 9, 11, 1, 2, 11, 11, 9]);
});

test('paid and sample natal reports preserve the same houses and disclose the calculation method', () => {
  const { report, wheel } = buildPaidReport('ASTRO_BIRTH_CHART', {
    'natal-date':lima.date, 'natal-time':lima.time, 'natal-offset':String(lima.offset), location:'0',
  });
  const sample = sampleReport('ASTRO_BIRTH_CHART');
  assert.deepEqual(wheel?.positions.map(item => item.house), sample.wheel?.positions.map(item => item.house));
  for (const entry of [report, sample.report]) {
    const method = entry.sections.find(section => section.title === wholeSignLabel.es);
    assert.ok(method?.lines.includes(wholeSignExplanation.es));
  }
});
