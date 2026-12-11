import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceBetween, inspectTrack, validPoint } from '../src/lib/running-territory.ts';

const point = (x: number, y: number) => ({ lat: y / 111_195, lon: x / 111_195 });
const square = [[0,0],[200,0],[200,200],[0,200],[0,0]].map(([x,y]) => point(x,y));

test('a complete circuit claims its interior without adding an artificial closure to distance', () => {
  const result = inspectTrack(square);
  assert.equal(result.issue, null);
  assert.ok(Math.abs(result.distance - 800) < 1);
  assert.ok(Math.abs(result.area - 40_000) < 2);
  const nearStart = inspectTrack([...square.slice(0, -1), point(0, 45)]);
  assert.equal(nearStart.issue, null);
  assert.ok(Math.abs(nearStart.distance - 755) < 1);
});

test('open, interrupted, overlapping and short tracks cannot claim territory', () => {
  assert.equal(inspectTrack(square.slice(0, -1)).issue, 'open');
  assert.equal(inspectTrack(square, true).issue, 'signal');
  assert.equal(inspectTrack(square.map(({lat, lon}) => ({lat: lat * 5, lon: lon * 5}))).issue, 'signal');
  assert.equal(inspectTrack([square[0],square[2],square[1],square[3],square[0]]).issue, 'crossing');
  assert.equal(inspectTrack(square.slice(0, 2)).issue, 'short');
});

test('routes near the antimeridian stay local and latitude bounds are enforced', () => {
  const route = [
    {lat:0,lon:179.999},{lat:0,lon:-179.999},
    {lat:.002,lon:-179.999},{lat:.002,lon:179.999},{lat:0,lon:179.999},
  ];
  assert.ok(distanceBetween(route[0],route[1]) < 250);
  assert.equal(inspectTrack(route).issue, null);
  assert.ok(inspectTrack(route).area < 60_000);
  assert.equal(validPoint({lat:100,lon:0}), false);
});
