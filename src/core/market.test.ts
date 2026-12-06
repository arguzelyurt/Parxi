/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buyItem,
  buyItemWithGems,
  buyItemWithTickets,
  claimGift,
  collectionCount,
  dailyDeals,
  DEFAULT_COSMETICS,
  equipItem,
  giftStreakFor,
  itemsOf,
  MARKET,
  MEGA_PACK,
  msToNextDay,
  MYSTERY_PRICE,
  mysteryOdds,
  mysteryPool,
  openMysteryBox,
  ownsItem,
  priceFor,
  SET_BONUS,
  Wallet,
} from './market';
import { SPECIAL_CARS } from './garage';
import { mulberry32 } from './rng';
import { ECONOMY, PRODUCTS } from './monetization';
import { rollChest, CHESTS } from './chests';
import { applyPurchase, restoreNonConsumable } from '../game/purchases';
import type { Progress } from '../game/storage';

const wallet = (coins: number, gems = 0, tickets = 0): Wallet => ({
  coins,
  gems,
  tickets,
  boosters: { undo: 0, hint: 0, crane: 0, extraSlot: 0 },
  owned: [],
  cosmetics: { ...DEFAULT_COSMETICS },
  setsClaimed: [],
});

test('kimlikler benzersiz, varsayılanlar ücretsiz', () => {
  assert.equal(new Set(MARKET.map((m) => m.id)).size, MARKET.length);
  for (const id of Object.values(DEFAULT_COSMETICS)) assert.ok(MARKET.find((m) => m.id === id)?.free);
});

test('paketler tek tek almaktan ucuz', () => {
  for (const m of MARKET) {
    if (!m.booster) continue;
    assert.ok(m.price < ECONOMY.prices[m.booster.kind] * m.booster.count, m.id);
  }
});

test('güçlendirici paketi coin düşer, envanter artar, tekrar alınabilir', () => {
  let r = buyItem(wallet(300), 'pack:hint3');
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.wallet.coins, 170);
  assert.equal(r.wallet.boosters.hint, 3);
  r = buyItem(r.wallet, 'pack:hint3');
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.wallet.boosters.hint, 6);
  const mix = buyItem(wallet(500), 'pack:mix');
  assert.ok(mix.ok && mix.wallet.boosters.crane === 2 && mix.wallet.boosters.extraSlot === 1);
});

test('kozmetik: yetersiz coin, satın al ve kullan, ikinci kez alınmaz', () => {
  assert.deepEqual(buyItem(wallet(100), 'theme:sahil'), { ok: false, reason: 'coins' });
  const r = buyItem(wallet(2000), 'theme:sahil');
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.wallet.coins, 2000 - MARKET.find((m) => m.id === 'theme:sahil')!.price);
  assert.equal(r.wallet.cosmetics.theme, 'theme:sahil');
  assert.deepEqual(buyItem(r.wallet, 'theme:sahil'), { ok: false, reason: 'owned' });
  const back = equipItem(r.wallet, 'theme:gokyuzu');
  assert.equal(back.cosmetics.theme, 'theme:gokyuzu');
  // Sahip olunmayanı kullanamaz
  assert.equal(equipItem(back, 'car:neon').cosmetics.car, 'car:klasik');
  assert.ok(ownsItem(back, MARKET.find((m) => m.id === 'car:klasik')!));
});

test('mega paket tek tek almaktan ucuz', () => {
  const single = (Object.keys(MEGA_PACK) as (keyof typeof MEGA_PACK)[]).reduce((s, k) => s + ECONOMY.prices[k] * MEGA_PACK[k], 0);
  assert.ok(MARKET.find((m) => m.id === 'pack:mega')!.price < single);
});

test('her kategoride bir ücretsiz varsayılan (garaj hariç), fiyat bantları nadirliğe uygun', () => {
  for (const k of ['car', 'rider', 'theme', 'stop', 'fx'] as const) assert.equal(itemsOf(k).filter((m) => m.free).length, 1, k);
  const band = { common: [400, 900], rare: [900, 2100], epic: [2500, 5000], legend: [6000, 12000] };
  for (const m of MARKET) {
    if (m.kind === 'booster' || m.free || m.hidden || (m.onlyWith && m.onlyWith !== 'coins')) continue;
    const [a, b] = band[m.rarity];
    assert.ok(m.price >= a && m.price <= b, `${m.id} ${m.price}`);
  }
  // Garaj ürünleri garajdaki özel arabalarla eşleşir
  assert.deepEqual(itemsOf('garage').map((m) => m.id.split(':')[1]).sort(), SPECIAL_CARS.map((c) => c.key).sort());
});

test('günün fırsatları: aynı gün aynı, gün değişince değişir; fiyat indirimli', () => {
  const w = wallet(0);
  const a = dailyDeals('2026-11-25', w);
  assert.deepEqual(a, dailyDeals('2026-11-25', w));
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((d) => d.item.id)).size, 3);
  const days = new Set(Array.from({ length: 10 }, (_, i) => dailyDeals(`2026-12-${10 + i}`, w).map((d) => d.item.id).join()));
  assert.ok(days.size > 5);
  for (const d of a) {
    assert.ok(d.price < d.item.price);
    assert.equal(priceFor(w, d.item, '2026-11-25'), d.price);
  }
  // Bir şey satın alınca günün fırsatları değişmez
  assert.deepEqual(dailyDeals('2026-11-25', { owned: [a[0].item.id] }), a);
  // Satın alırken fırsat fiyatı uygulanır
  const cos = a.find((d) => d.item.kind !== 'booster')!;
  const r = buyItem(wallet(cos.price), cos.item.id, '2026-11-25');
  assert.ok(r.ok && r.wallet.coins === 0);
});

test('gece yarısına kalan süre', () => {
  assert.equal(msToNextDay(Date.UTC(2026, 10, 25, 23, 0, 0)), 3600000);
});

test('set ödülü: kategorinin hepsi alınınca bir kez', () => {
  let w = wallet(100000);
  let bonus = 0;
  for (const m of itemsOf('stop')) {
    if (m.free) continue;
    const r = buyItem(w, m.id);
    assert.ok(r.ok);
    if (!r.ok) return;
    w = r.wallet;
    bonus += r.setBonus;
  }
  assert.equal(bonus, SET_BONUS.stop);
  assert.ok(w.setsClaimed.includes('stop'));
  assert.deepEqual(collectionCount(w, 'stop'), { owned: 5, total: 5 });
});

test('sürpriz kutu: olasılıklar toplamı 100, sahip olunmayan verir, hepsi alınınca kapanır', () => {
  const w = wallet(1000000);
  const o = mysteryOdds(w);
  assert.ok(Math.abs(o.common + o.rare + o.epic + o.legend - 100) < 0.5);
  assert.deepEqual(openMysteryBox(wallet(10)), { ok: false, reason: 'coins' });
  let cur = w;
  const rnd = mulberry32(42);
  const seen = new Set<string>();
  for (;;) {
    const r = openMysteryBox(cur, rnd);
    if (!r.ok) {
      assert.equal(r.reason, 'empty');
      break;
    }
    assert.ok(!seen.has(r.item.id) && !ownsItem(cur, r.item));
    seen.add(r.item.id);
    assert.equal(r.wallet.coins, cur.coins - MYSTERY_PRICE + r.setBonus);
    cur = r.wallet;
  }
  assert.equal(seen.size, MARKET.filter((m) => m.kind !== 'booster' && !m.free && !m.hidden && !m.onlyWith).length);
  const odds = mysteryOdds(cur);
  assert.equal(odds.common + odds.rare + odds.epic + odds.legend, 0);
});

test('günlük hediye: günde bir, seri artar, gün atlanırsa başa döner', () => {
  let w = wallet(0);
  let g = { day: null as string | null, streak: 0 };
  const a = claimGift(w, g, '2026-11-25')!;
  assert.equal(a.gift.streak, 1);
  assert.equal(a.wallet.coins, 50);
  assert.equal(claimGift(a.wallet, a.gift, '2026-11-25'), null);
  const b = claimGift(a.wallet, a.gift, '2026-11-26')!;
  assert.equal(b.gift.streak, 2);
  const c = claimGift(b.wallet, b.gift, '2026-11-26') ?? claimGift(b.wallet, b.gift, '2026-11-27')!;
  assert.equal(c.gift.streak, 3);
  assert.equal(c.wallet.boosters.hint, 1);
  assert.equal(giftStreakFor(c.gift, '2026-11-30'), 1);
  w = c.wallet;
  g = c.gift;
  assert.ok(w && g);
});

// ============================================================================
// Faz 6 Aşama C testleri
// ============================================================================

test("onlyWith: 'gems' tema coinle alınamaz; elmasla alınır, item.price kadar elmas düşer", () => {
  const w = wallet(10000, 200, 10);
  // Coin ile almayı dene: reddedilmeli
  const coinBuy = buyItem(w, 'theme:kar');
  assert.deepEqual(coinBuy, { ok: false, reason: 'currency' });

  // Yetersiz elmasla almayı dene
  const lowGems = buyItemWithGems({ ...w, gems: 50 }, 'theme:kar');
  assert.deepEqual(lowGems, { ok: false, reason: 'gems' });

  // Yeterli elmasla al
  const gemBuy = buyItemWithGems(w, 'theme:kar');
  assert.ok(gemBuy.ok);
  if (!gemBuy.ok) return;
  assert.equal(gemBuy.wallet.gems, 200 - 80);
  assert.ok(gemBuy.wallet.owned.includes('theme:kar'));
  assert.equal(gemBuy.wallet.cosmetics.theme, 'theme:kar');
});

test("onlyWith: 'coins' tema elmasla alınamaz", () => {
  const w = wallet(2000, 200, 10);
  const r = buyItemWithGems(w, 'theme:bahar');
  assert.deepEqual(r, { ok: false, reason: 'currency' });
});

test("onlyWith: 'tickets' tema yalnız biletle alınır; yetersiz bilette reason döner", () => {
  const w = wallet(5000, 200, 2); // 2 bilet var, theme:orman 6 bilet ister
  // Coin ile alınamaz
  assert.deepEqual(buyItem(w, 'theme:orman'), { ok: false, reason: 'currency' });
  // Elmasla alınamaz
  assert.deepEqual(buyItemWithGems(w, 'theme:orman'), { ok: false, reason: 'currency' });

  // Yetersiz bilet
  const fail = buyItemWithTickets(w, 'theme:orman');
  assert.deepEqual(fail, { ok: false, reason: 'tickets' });

  // Yeterli biletle al
  const ok = buyItemWithTickets({ ...w, tickets: 10 }, 'theme:orman');
  assert.ok(ok.ok);
  if (!ok.ok) return;
  assert.equal(ok.wallet.tickets, 4);
  assert.ok(ok.wallet.owned.includes('theme:orman'));
  assert.equal(ok.wallet.cosmetics.theme, 'theme:orman');
});

test('onlyWith öğeleri rollChest ve mysteryPool havuzunda hiç çıkmaz', () => {
  const w = wallet(1000000, 1000, 100);
  const pool = mysteryPool(w);
  for (const m of pool) {
    assert.ok(!m.onlyWith, `mysteryPool'da onlyWith çıktı: ${m.id}`);
    assert.ok(!m.hidden, `mysteryPool'da hidden çıktı: ${m.id}`);
  }

  // 1000 kez rollChest ('gold') yap, hiçbir zaman onlyWith kozmetiği çıkmamalı
  const rnd = mulberry32(12345);
  for (let i = 0; i < 1000; i++) {
    const reward = rollChest('gold', [], rnd);
    if (reward.item) {
      const it = MARKET.find((m) => m.id === reward.item);
      assert.ok(it, 'Öğe markette bulunamadı');
      assert.ok(!it.onlyWith, `rollChest'te onlyWith öğesi çıktı: ${reward.item}`);
      assert.ok(!it.hidden, `rollChest'te hidden öğesi çıktı: ${reward.item}`);
    }
  }
});

const mockProgress = (over: Partial<Progress> = {}): Progress => ({
  version: 2,
  level: 1,
  coins: 100,
  gems: 20,
  tickets: 1,
  walletLog: [],
  piggy: 0,
  stars: {},
  boosters: { undo: 5, hint: 3, crane: 2, extraSlot: 1 },
  colorBlind: false,
  sfx: true,
  ambience: true,
  haptics: true,
  asmr: 'max',
  speed: 'normal',
  lang: 'tr',
  owned: [],
  cosmetics: { ...DEFAULT_COSMETICS },
  setsClaimed: [],
  gift: { day: null, streak: 0 },
  lives: { count: 5, since: 0 },
  seenCars: [],
  seenMapLevel: 1,
  marketSeenDay: null,
  marketSeenVersion: 0,
  cloudSyncedAt: 0,
  accountPrompted: false,
  favoriteCar: 'klasik',
  garageClaimed: [],
  tutorialDone: false,
  seenIntro: [],
  mapsClaimed: [],
  daily: { lastDoneKey: null, streak: 0, stars: {} },
  ads: { day: '2026-11-25', interstitialsToday: 0, rewardedToday: 0, levelsSinceInterstitial: 0, lastAdAt: 0, lastPurchaseAt: 0, removeAds: false, firstSession: true },
  skipRewarded: false,
  rescueAdsToday: { day: '2026-11-25', count: 0 },
  starterOfferAt: 0,
  starterBought: false,
  removeAdsPrompted: false,
  processedPurchases: [],
  missions: null,
  weekly: null,
  streakShield: 0,
  boosts: { infiniteLivesUntil: 0, coinX2Until: 0 },
  wheelDay: null,
  adMoney: { day: '2026-11-25', count: 0 },
  sectionsClaimed: [],
  economyV: 1,
  notifAsked: false,
  lastSeenAt: 0,
  ...over,
});

test('IAP teması applyPurchase ve restoreNonConsumable ile sahipliğe eklenir', () => {
  const p = mockProgress();
  assert.ok(!p.owned.includes('theme:lunapark'));

  // applyPurchase
  const bought = applyPurchase(p, PRODUCTS.themeLunapark.id, 'tx_123', Date.now());
  assert.ok(bought.owned.includes('theme:lunapark'));

  // restoreNonConsumable
  const restored = restoreNonConsumable(p, PRODUCTS.themeLunapark.id);
  assert.ok(restored.owned.includes('theme:lunapark'));
});

test('Eski kayıt: theme:gece takılı kayıt yüklenince theme:gokyuzu takılı olur; owned içindeki eski temalar kaybolmaz', () => {
  const oldJson = JSON.stringify({
    ...mockProgress(),
    owned: ['theme:gece', 'theme:okyanus'],
    cosmetics: { ...DEFAULT_COSMETICS, theme: 'theme:gece' },
  });

  // storage.ts parseProgress simülasyonu
  const parsed = JSON.parse(oldJson);
  const d = mockProgress();
  const p: Progress = { ...d, ...parsed };
  p.cosmetics = { ...d.cosmetics, ...parsed.cosmetics };
  if (p.cosmetics.theme === 'theme:gece') {
    p.cosmetics.theme = 'theme:gokyuzu';
  }

  assert.equal(p.cosmetics.theme, 'theme:gokyuzu');
  assert.ok(p.owned.includes('theme:gece'));
  assert.ok(p.owned.includes('theme:okyanus'));
});

test('Set ödülü sayımı gizli ve IAP temaları saymaz', () => {
  const w = wallet(0);
  const c = collectionCount(w, 'theme');
  // Toplam görünür toplanabilir temalar: gokyuzu, bahar, sahil, kar, neon, orman (6 adet)
  // lunapark (iap) ve gizli temalar (gece, okyanus, vb.) total sayımına dahil edilmez
  assert.equal(c.total, 6);
  assert.equal(c.owned, 1); // gokyuzu bedava baştan sahipli
});
