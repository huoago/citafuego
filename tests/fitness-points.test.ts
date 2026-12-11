import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GENESIS_HASH, POINTS_POOL_CAP, POINTS_V2_CAP, retiredUnits, timeRewardUnits, nextIssuanceHash, rewardUnits, REWARD_SLOTS, SUPPLY_CAP_POINTS, UNITS_PER_POINT } from '../src/lib/fitness-points.ts';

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

test('each reward pool halves by epoch and retirement consumes only its reserved fifth',()=>{
  assert.equal(POINTS_V2_CAP,1_000_000_000);
  assert.equal(POINTS_POOL_CAP*5,POINTS_V2_CAP);
  assert.equal(retiredUnits(0),0);
  assert.equal(retiredUnits(1),50_000_000*UNITS_PER_POINT);
  assert.equal(retiredUnits(4),POINTS_POOL_CAP*UNITS_PER_POINT);
  assert.equal(retiredUnits(40),POINTS_POOL_CAP*UNITS_PER_POINT);
  assert.equal(timeRewardUnits('signup',0),2*UNITS_PER_POINT);
  assert.equal(timeRewardUnits('referral',1),2*UNITS_PER_POINT);
  assert.equal(timeRewardUnits('conquest',2),16*UNITS_PER_POINT);
  assert.equal(timeRewardUnits('conquest',16),1);
  assert.equal(timeRewardUnits('conquest',17),0);
});

test('v2 receipts bind the reward pool and calendar epoch',async()=>{
  const commitment='abc0'.repeat(16);
  const expected=createHash('sha256').update(GENESIS_HASH+':1:1024:'+commitment+':signup:1').digest('hex');
  assert.equal(await nextIssuanceHash(GENESIS_HASH,1,1024,commitment,'signup',1),expected);
  assert.notEqual(await nextIssuanceHash(GENESIS_HASH,1,1024,commitment,'referral',1),expected);
});
