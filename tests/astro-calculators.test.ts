import assert from 'node:assert/strict';
import test from 'node:test';
import { birthTimes } from '../src/lib/astro/birth-input.ts';
import { calculateBazi, lunarCalendar } from '../src/lib/astro/bazi.ts';
import { calculateNatalChart } from '../src/lib/astro/natal-chart.ts';
import { calculateZiWei } from '../src/lib/astro/zi-wei.ts';

test('validates civil dates and applies the birth UTC offset', () => {
  assert.throws(() => birthTimes({ date: '2023-02-29', offset: 0 }), /fecha válida/);
  assert.throws(() => birthTimes({ date: '2024-02-29', time: '24:00', offset: 0 }), /hora válida/);
  assert.equal(birthTimes({ date: '2024-02-29', time: '21:30', offset: -300 }).instant.toISOString(), '2024-03-01T02:30:00.000Z');
});

test('BaZi crosses Lichun at the same instant in Peru and China', () => {
  const date = '2024-02-04';
  const before = calculateBazi({ date, time: '03:26', offset: -300 });
  const after = calculateBazi({ date, time: '03:28', offset: -300 });
  const china = calculateBazi({ date, time: '16:28', offset: 480 });
  assert.deepEqual(before.pillars.map(item => item.symbols), ['癸卯', '乙丑', '戊戌', '甲寅']);
  assert.deepEqual(after.pillars.map(item => item.symbols), ['甲辰', '丙寅', '戊戌', '甲寅']);
  assert.deepEqual(after.pillars.slice(0, 2), china.pillars.slice(0, 2));
  assert.equal(calculateBazi({ date, offset: -300 }).pillars.length, 3);
  assert.equal(after.distribution.reduce((sum, item) => sum + item.count, 0), 8);
});

test('the BaZi day and its Zi-hour stem use the same civil day before midnight', () => {
  const date = '2024-02-10';
  const early = calculateBazi({ date, time: '00:30', offset: 480 });
  const late = calculateBazi({ date, time: '23:30', offset: 480 });
  assert.equal(early.pillars[2].symbols, late.pillars[2].symbols);
  assert.equal(early.pillars[3].symbols, late.pillars[3].symbols);
});

test('Chinese lunar calendar returns leap months and exactly 24 terms of the selected year', () => {
  // Hong Kong Observatory 2024 and 2023 Gregorian–lunar calendar tables.
  const newYear = lunarCalendar('2024-02-10');
  assert.deepEqual([newYear.year, newYear.month, newYear.day, newYear.animal], [2024, 1, 1, 'Dragón']);
  assert.equal(lunarCalendar('2023-03-22').leap, true);
  for (const year of [1901, 2024, 2099]) {
    const terms = lunarCalendar(`${year}-12-31`).solarTerms;
    assert.equal(terms.length, 24);
    assert.ok(terms.every(term => term.date.startsWith(`${year}-`)));
    assert.deepEqual(terms.map(term => term.date), terms.map(term => term.date).sort());
  }
  assert.equal(newYear.solarTerms.at(-1)?.date, '2024-12-21');
});

test('natal positions use the instant, while the ascendant and houses use location', () => {
  const lima = calculateNatalChart({ date: '2000-01-01', time: '07:00', offset: -300, latitude: -12.0464, longitude: -77.0428 });
  const greenwich = calculateNatalChart({ date: '2000-01-01', time: '12:00', offset: 0, latitude: 51.48, longitude: 0 });
  assert.equal(lima.positions.length, 10);
  assert.ok(Math.abs(lima.positions[0].longitude - 280.37) < 0.03);
  assert.deepEqual(lima.positions.map(position => position.longitude), greenwich.positions.map(position => position.longitude));
  assert.notEqual(lima.ascendant.sign, greenwich.ascendant.sign);
  assert.ok(lima.positions.every(position => position.house >= 1 && position.house <= 12));
  assert.throws(() => calculateNatalChart({ date: '2000-01-01', time: '07:00', offset: -300, latitude: 100, longitude: 0 }), /latitud/);
});

test('Zi Wei resolves leap-month charts into twelve distinct palaces', () => {
  const chart = calculateZiWei('1998-07-08', '13:00', 'male');
  assert.equal(new Set(chart.palaces.map(palace => palace.name)).size, 12);
  assert.match(chart.lunarDate, /leap-5/);
  assert.equal(chart.palaces.filter(palace => palace.body).length, 1);
  assert.equal(chart.palaces.find(palace => palace.symbol === '命宫')?.stars[0], 'Ju Men');
});
