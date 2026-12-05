import assert from 'node:assert/strict';
import test from 'node:test';
import { hexagrams, type Line } from '../src/lib/astro/iching.ts';
import { arrangeLiuYao, divinationCalendar } from '../src/lib/astro/liu-yao.ts';
import { meiHuaByDate, meiHuaByLunarParts, meiHuaByNumbers } from '../src/lib/astro/mei-hua.ts';
import { yarrowChange, yarrowLine } from '../src/lib/astro/yarrow.ts';
import { facePalaces, faceThirds, palmEntries } from '../src/lib/astro/chinese-atlas.ts';

test('Liu Yao assigns all 64 hexagrams to eight palaces with consistent world and response positions', () => {
  const group = new Map<number, number[]>();
  for (const entry of hexagrams) {
    const chart = arrangeLiuYao(Array.from(entry.pattern, bit => bit === '1' ? 7 : 8),'2025-01-16','16:00');
    assert.equal(chart.main.number, entry.number);
    assert.equal(chart.changed.number, entry.number);
    const {host,response,native} = chart.palace;
    assert.equal(Math.abs(host - response),3);
    const numbers = group.get(native.number) ?? [];
    numbers.push(entry.number);
    group.set(native.number,numbers);
  }
  assert.equal(group.size,8);
  for (const numbers of group.values()) assert.equal(numbers.length,8);
  const orderedStages = ['八純','一世','二世','三世','四世','五世','遊魂','歸魂'];
  assert.deepEqual([1,44,33,12,20,23,35,14].map(number => {
    const entry = hexagrams[number-1];
    return arrangeLiuYao(Array.from(entry.pattern, bit => bit === '1' ? 7 : 8),'2025-01-16','16:00').palace.stage;
  }), orderedStages);
});

test('Na Jia changes only moving lines and retains the principal palace element', () => {
  const chart = arrangeLiuYao([9,7,7,7,7,7],'2025-01-16','16:00');
  assert.deepEqual([chart.main.number,chart.changed.number],[1,44]);
  assert.deepEqual(chart.rows.map(line => line.stem + line.branch),['甲子','甲寅','甲辰','壬午','壬申','壬戌']);
  assert.deepEqual(chart.rows[0].changed,{stem:'辛',branch:'丑',element:'土',relation:'父母'});
  assert.equal(chart.rows[2].seat,'應');
  assert.equal(chart.rows[5].seat,'世');
  assert.equal(chart.rows[3].empty,true);
  assert.equal(chart.rows[0].spirit,'青龍');
  const gou = arrangeLiuYao([8,7,7,7,7,7],'2025-01-16','16:00');
  assert.deepEqual(gou.rows[1].hidden,{stem:'甲',branch:'寅',element:'木',relation:'妻財'});
  assert.throws(() => arrangeLiuYao([5,7,7,7,7,7] as Line[],'2025-01-16','16:00'));
});

test('calendar distinguishes lunar new year, Lichun, and the change of civil day at midnight', () => {
  const before = divinationCalendar('2025-02-03','22:10');
  const after = divinationCalendar('2025-02-03','22:11');
  assert.deepEqual([before.year,before.solarYear,before.month],['乙巳','甲辰','丁丑']);
  assert.deepEqual([after.solarYear,after.month],['乙巳','戊寅']);
  assert.equal(divinationCalendar('2025-02-03','23:59').day,'癸卯');
  assert.equal(divinationCalendar('2025-02-04','00:00').day,'甲辰');
  assert.throws(() => divinationCalendar('2025-02-30','12:00'));
  assert.throws(() => divinationCalendar('2025-02-03','24:00'));
});

test('Mei Hua reproduces the classic plum case and makes the remainder-zero rule explicit', () => {
  const result = meiHuaByDate('2025-01-16','16:00');
  assert.deepEqual(result.lunar,{year:'甲辰',yearBranch:5,month:12,day:17,hourBranch:9,leap:false});
  assert.deepEqual([result.main.number,result.nuclear.number,result.changed.number,result.moving],[49,44,31,1]);
  assert.deepEqual([result.body.zh,result.use.zh,result.relationship],['兑','离','useControls']);
  assert.equal(meiHuaByLunarParts(5,12,17,9).main.number,49);
  assert.deepEqual([meiHuaByNumbers(8,16).main.number,meiHuaByNumbers(8,16).moving],[2,6]);
  assert.equal(meiHuaByDate('2025-07-25','23:00').lunar.leap,true);
  assert.throws(() => meiHuaByNumbers(0,1));
  assert.throws(() => meiHuaByLunarParts(1,13,1,1));
});

test('yarrow reproduces 1:5:7:3 across all equally weighted residue triples', () => {
  const counts = [0,0,0,0];
  for (let packed = 0; packed < 64; packed++) {
    let call = 0;
    const result = yarrowLine(() => {
      const next = call++;
      return next % 2 ? 0 : (packed >> next) & 3;
    });
    counts[result.value - 6]++;
    for (const change of result.changes) {
      assert.equal(change.left + change.right, change.stalks);
      assert.equal(change.remaining % 4,0);
    }
  }
  assert.deepEqual(counts,[4,20,28,12]);
  assert.throws(() => yarrowChange(49,48));
});

test('historical atlases define five palm markers, three sections, and twelve separate palaces', () => {
  for (const [entries, count] of [[palmEntries,5],[faceThirds,3],[facePalaces,12]] as const) {
    assert.equal(new Set(entries.map(entry => entry.id)).size,count);
    assert.equal(new Set(entries.map(entry => `${entry.x},${entry.y}`)).size,count);
    assert.ok(entries.every(entry => entry.note[0] && entry.note[1]));
  }
  assert.equal(facePalaces.find(entry => entry.id === 'property')?.zone[0],'两眼');
});
