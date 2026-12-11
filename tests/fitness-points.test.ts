import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GENESIS_HASH, nextIssuanceHash, rewardUnits, REWARD_SLOTS, SUPPLY_CAP_POINTS, UNITS_PER_POINT } from '../src/lib/fitness-points.ts';

test('the global issuance halves every 1,024 eligible conquests and ends at its hard cap',()=>{
  assert.equal(rewardUnits(0),0);
  assert.equal(rewardUnits(1),65536);
  assert.equal(rewardUnits(1024),65536);
  assert.equal(rewardUnits(1025),32768);
  assert.equal(rewardUnits(REWARD_SLOTS),64);
  assert.equal(rewardUnits(REWARD_SLOTS+1),0);
  let total=0;
  for (let i=1;i<=REWARD_SLOTS;i++) total+=rewardUnits(i);
  assert.equal(total,SUPPLY_CAP_POINTS*UNITS_PER_POINT);
});

test('a receipt binds serial, reward, private claimant commitment and the previous checkpoint',async()=>{
  const commitment='abc0'.repeat(16);
  const expected=createHash('sha256').update(GENESIS_HASH+':1:65536:'+commitment).digest('hex');
  assert.equal(await nextIssuanceHash(GENESIS_HASH,1,65536,commitment),expected);
  assert.notEqual(await nextIssuanceHash(GENESIS_HASH,1,65536,'b'.repeat(64)),expected);
  assert.notEqual(await nextIssuanceHash(expected,1,65536,commitment),expected);
});
