import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateActivity, movementAt, type Sample } from '../src/lib/territory-activity.ts';

const kmhTrack = (speed:number):Sample[] => [
  [0,0],[40,0],[80,0],[120,0],[120,40],[120,80],[120,120],[80,120],[40,120],[0,120],[0,80],[0,40],[0,0],
].map(([x,y], index) => ({lat:y/111_195,lon:x/111_195,accuracy:8,time:1_700_000_000_000 + Math.round(index*144_000/speed)}));

test('walking, running, and cycling close the same loop with their own speed',()=>{
  for (const [speed,mode] of [[5,'walk'],[11,'run'],[25,'ride']] as const) {
    const stats = evaluateActivity(kmhTrack(speed));
    assert.equal(stats.mode,mode);
    assert.equal(stats.ready,true);
    assert.ok(Math.abs(stats.speed-speed)<.05);
    assert.ok(Math.abs(stats.distance-480)<2);
    assert.deepEqual(stats.coordinates[0],stats.coordinates.at(-1));
  }
  assert.equal(movementAt(7),'run');
  assert.equal(movementAt(16),'ride');
});

test('a gap, open loop or impossible speed cannot qualify for conquest',()=>{
  const route=kmhTrack(11);
  assert.equal(evaluateActivity(route.slice(0,-3)).ready,false);
  assert.equal(evaluateActivity(kmhTrack(95)).ready,false);
  assert.equal(evaluateActivity(route.map((p,i)=>({...p,time:p.time + (i>3?95_000:0)}))).ready,false);
  assert.equal(evaluateActivity(route.map((p,i)=>({...p,accuracy:i>1?60:8}))).ready,false);
});


test('published boundaries do not encode which vertex started the activity',()=>{
  const first = kmhTrack(12);
  const ring = first.slice(0,-1);
  const second = [...ring.slice(4),...ring.slice(0,4),ring[4]]
    .map((sample,index)=>({...sample,time:first[index].time}));
  assert.notDeepEqual([first[0].lat,first[0].lon],[second[0].lat,second[0].lon]);
  assert.deepEqual(evaluateActivity(second).coordinates,evaluateActivity(first).coordinates);
});
