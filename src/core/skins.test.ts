import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STOPS } from '../game/skins';
import { CAR_MODELS, COLLECTION_MILESTONES, SPECIAL_CARS } from './garage';
import { MAX_LEVEL } from './maps';
import { itemsOf, keyOf } from './market';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test('satılan her durağın görünümü var', () => {
  for (const m of itemsOf('stop')) assert.ok(STOPS[`stop:${keyOf(m.id)}`], m.id);
});

test('durak zeminleri açık renk: yolcular hiçbir kaplamada kaybolmaz', () => {
  for (const [id, s] of Object.entries(STOPS)) {
    assert.ok(luminance(s.floor) > 0.75, `${id} yolcu zemini koyu`);
    assert.ok(luminance(s.rail) > 0.75, `${id} kart zemini koyu`);
  }
});

test('garaj 1000. seviyeye kadar yeter: iki yeni araba arası en çok 50 seviye', () => {
  const levels = CAR_MODELS.map((m) => m.level);
  assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
  assert.equal(levels.at(-1), MAX_LEVEL);
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] - levels[i - 1] <= 50, `${CAR_MODELS[i].key} çok geç`);
});

test('en büyük koleksiyon hedefi araba sayısına eşit', () => {
  assert.equal(COLLECTION_MILESTONES.at(-1)!.count, CAR_MODELS.length + SPECIAL_CARS.length);
});
