// Game Center başarımları. Durum kayıttan hesaplanır: eskiden kazanılanlar da sayılır.
// Kimlikler ve puanlar App Store Connect'te birebir aynı açılmalı (docs/GAME-CENTER.md).

import { CAR_MODELS, SPECIAL_CARS } from './garage';

export interface AchievementState {
  level: number;
  stars: Record<string, number>;
  owned: string[];
  daily: { streak: number };
  setsClaimed: string[];
}

export interface Achievement {
  id: string;
  points: number;
  goal: number;
  value(p: AchievementState): number;
  tr: [name: string, desc: string];
  en: [name: string, desc: string];
}

const levelsDone = (p: AchievementState) => Math.max(0, p.level - 1);
const totalStars = (p: AchievementState) => Object.values(p.stars).reduce((a, b) => a + b, 0);
const cars = (p: AchievementState) =>
  CAR_MODELS.filter((m) => m.level <= Math.max(1, levelsDone(p))).length + SPECIAL_CARS.filter((m) => p.owned.includes(`garage:${m.key}`)).length;

const A = (key: string, points: number, goal: number, value: Achievement['value'], tr: Achievement['tr'], en: Achievement['en']): Achievement => ({
  id: `parxi.ach.${key}`,
  points,
  goal,
  value,
  tr,
  en,
});

export const ACHIEVEMENTS: Achievement[] = [
  A('first_level', 5, 1, levelsDone, ['İlk Park', 'İlk seviyeyi bitir'], ['First Park', 'Finish your first level']),
  A('level_25', 10, 25, levelsDone, ['Acemi Şoför', '25 seviye bitir'], ['Rookie Driver', 'Finish 25 levels']),
  A('level_100', 25, 100, levelsDone, ['Otopark Ustası', '100 seviye bitir'], ['Parking Pro', 'Finish 100 levels']),
  A('level_250', 40, 250, levelsDone, ['Trafik Canavarı', '250 seviye bitir'], ['Traffic Tamer', 'Finish 250 levels']),
  A('level_500', 75, 500, levelsDone, ['Yarı Yol', '500 seviye bitir'], ['Halfway There', 'Finish 500 levels']),
  A('level_1000', 100, 1000, levelsDone, ['Parxi Efsanesi', '1000 seviyenin hepsini bitir'], ['Parxi Legend', 'Finish all 1,000 levels']),
  A('stars_50', 15, 50, totalStars, ['Yıldız Toplayıcı', '50 yıldız topla'], ['Star Collector', 'Collect 50 stars']),
  A('stars_300', 40, 300, totalStars, ['Yıldız Yağmuru', '300 yıldız topla'], ['Star Shower', 'Collect 300 stars']),
  A('stars_1500', 75, 1500, totalStars, ['Gökyüzü Senin', '1500 yıldız topla'], ['Own the Sky', 'Collect 1,500 stars']),
  A('cars_10', 15, 10, cars, ['Küçük Garaj', 'Garajında 10 araba olsun'], ['Small Garage', 'Own 10 cars']),
  A('cars_25', 40, 25, cars, ['Koleksiyoncu', 'Garajında 25 araba olsun'], ['Collector', 'Own 25 cars']),
  A('cars_47', 100, CAR_MODELS.length + SPECIAL_CARS.length, cars, ['Tam Koleksiyon', 'Bütün arabaları topla'], ['Full Collection', 'Collect every car']),
  A('streak_7', 25, 7, (p) => p.daily.streak, ['Bir Hafta', 'Günlük Otopark’ı 7 gün üst üste bitir'], ['One Week', 'Finish the Daily Lot 7 days in a row']),
  A('streak_30', 75, 30, (p) => p.daily.streak, ['Sadık Sürücü', 'Günlük Otopark’ı 30 gün üst üste bitir'], ['Loyal Driver', 'Finish the Daily Lot 30 days in a row']),
  A('first_style', 10, 1, (p) => p.owned.length, ['Yeni Tarz', 'Marketten ilk görünümünü al'], ['New Style', 'Get your first look from the Market']),
  A('special_car', 15, 1, (p) => p.owned.filter((o) => o.startsWith('garage:')).length, ['Özel Plaka', 'Marketten özel bir araba al'], ['Special Plate', 'Get a special car from the Market']),
  A('full_set', 40, 1, (p) => p.setsClaimed.length, ['Set Tamam', 'Bir market kategorisinin tamamını topla'], ['Complete Set', 'Collect a whole Market category']),
];

/** Başlanmış başarımların yüzdesi (0–100, tam sayı) */
export function achievementProgress(p: AchievementState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const a of ACHIEVEMENTS) {
    const pct = Math.min(100, Math.floor((a.value(p) / a.goal) * 100));
    if (pct > 0) out[a.id] = pct;
  }
  return out;
}

/** Son bildirilenden bu yana ilerleyenler */
export const improvedSince = (now: Record<string, number>, sent: Record<string, number>): Record<string, number> =>
  Object.fromEntries(Object.entries(now).filter(([id, pct]) => pct > (sent[id] ?? 0)));
