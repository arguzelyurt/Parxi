import assert from 'node:assert/strict';
import { test } from 'node:test';
import { achievementProgress, ACHIEVEMENTS, improvedSince } from './achievements';

const fresh = { level: 1, stars: {}, owned: [], daily: { streak: 0 }, setsClaimed: [] };

test('başarımlar Game Center sınırlarına uyar', () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
  for (const a of ACHIEVEMENTS) assert.ok(a.points > 0 && a.points <= 100, a.id);
  assert.ok(ACHIEVEMENTS.reduce((s, a) => s + a.points, 0) <= 1000);
});

test('yeni oyuncuda hiçbir başarım ilerlemiş değil', () => {
  assert.deepEqual(achievementProgress(fresh), { 'parxi.ach.cars_10': 10, 'parxi.ach.cars_25': 4, 'parxi.ach.cars_47': 2 });
});

test('ilerleme kayıttan hesaplanır, yalnız artanlar gönderilir', () => {
  const p = achievementProgress({ ...fresh, level: 26, stars: { 1: 3, 2: 3 }, daily: { streak: 7 } });
  assert.equal(p['parxi.ach.level_25'], 100);
  assert.equal(p['parxi.ach.level_100'], 25);
  assert.equal(p['parxi.ach.streak_7'], 100);
  assert.deepEqual(improvedSince(p, p), {});
});
