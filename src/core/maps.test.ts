/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimMap, mapAt, mapCompletedAt, mapOfLevel, mapReward, MAP_COUNT, MAX_LEVEL } from './maps';

test('toplam 1000 seviye, haritalar boşluksuz dizilir', () => {
  assert.equal(MAX_LEVEL, 1000);
  assert.deepEqual([mapAt(0).first, mapAt(0).last], [1, 20]);
  assert.equal(mapAt(MAP_COUNT - 1).last, 1000);
  for (let i = 1; i < MAP_COUNT; i++) assert.equal(mapAt(i).first, mapAt(i - 1).last + 1);
});

test('seviyenin haritası ve tamamlanma', () => {
  assert.equal(mapOfLevel(1).index, 0);
  assert.equal(mapOfLevel(20).index, 0);
  assert.equal(mapOfLevel(21).index, 1);
  assert.equal(mapCompletedAt(20)?.index, 0);
  assert.equal(mapCompletedAt(19), null);
  assert.equal(mapCompletedAt(1000)?.index, MAP_COUNT - 1);
  assert.equal(mapOfLevel(1001).index, MAP_COUNT - 1);
});

test('ödüller büyür ve bir kez verilir', () => {
  for (let i = 1; i < MAP_COUNT; i++) assert.ok(mapReward(i).coins > mapReward(i - 1).coins);
  const p = { coins: 0, gems: 0, boosters: { undo: 0, hint: 0, crane: 0, extraSlot: 0 }, mapsClaimed: [] as number[] };
  const a = claimMap(p, 4);
  assert.equal(a.coins, mapReward(4).coins);
  assert.equal(a.gems, 18);
  assert.equal(a.boosters.extraSlot, 1);
  assert.equal(claimMap(a, 4), a);
});
