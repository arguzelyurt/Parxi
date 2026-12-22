// Garaj: seviyelere bağlı açılan araba modelleri. Görseller assets/cars/<key>.png
// (768x384, sağa bakan, şeffaf arka plan; dışarıdan gelen görseller scripts/fit_car.py ile uyarlanır). Model, `level` numaralı seviye
// bitirilince açılır (ilk model baştan açık). Güzel modeller bilerek ileri seviyelerde.

export interface CarModel {
  key: string;
  /** Açıldığı seviye (özel arabalarda 0: yalnız market'ten) */
  level: number;
  special?: boolean;
}

export const CAR_MODELS: CarModel[] = [
  { key: 'altin', level: 1 },
  { key: 'taksi', level: 3 },
  { key: 'jip', level: 6 },
  { key: 'sedan', level: 10 },
  { key: 'golf', level: 15 },
  { key: 'polis', level: 20 },
  { key: 'dondurma', level: 25 },
  { key: 'klasik', level: 30 },
  { key: 'itfaiye', level: 40 },
  { key: 'minibus', level: 50 },
  { key: 'minik', level: 60 },
  { key: 'karavan', level: 70 },
  { key: 'cabrio', level: 80 },
  { key: 'ambulans', level: 95 },
  { key: 'okul', level: 110 },
  { key: 'pikap', level: 125 },
  { key: 'tir', level: 140 },
  { key: 'super', level: 160 },
  { key: 'limuzin', level: 180 },
  { key: 'f1', level: 200 },
  { key: 'canavar', level: 230 },
  { key: 'future', level: 260 },
  { key: 'buggy', level: 300 },
  { key: 'hotrod', level: 340 },
  { key: 'gtklasik', level: 380 },
  { key: 'arazi6', level: 420 },
  { key: 'camper', level: 460 },
  { key: 'ruzgar', level: 500 },
  { key: 'kraliyet', level: 545 },
  { key: 'lemans', level: 590 },
  { key: 'retrobus', level: 635 },
  { key: 'hiper', level: 680 },
  { key: 'kar', level: 725 },
  { key: 'krom', level: 770 },
  { key: 'amfibi', level: 815 },
  { key: 'neonracer', level: 860 },
  { key: 'hover', level: 900 },
  { key: 'marsgezgin', level: 940 },
  { key: 'ejder', level: 970 },
  { key: 'efsane', level: 1000 },
];

/** Yalnız market'te coin ile alınan özel arabalar (market kimliği: 'garage:<key>') */
export const SPECIAL_CARS: CarModel[] = ['cop', 'pizza', 'safari', 'vincli', 'uzay', 'elektrik', 'ralli'].map((key) => ({
  key,
  level: 0,
  special: true,
}));

export const carByKey = (key: string): CarModel =>
  CAR_MODELS.find((m) => m.key === key) ?? SPECIAL_CARS.find((m) => m.key === key) ?? CAR_MODELS[0];

/** Bitirilen en yüksek seviyeye göre açılmış modeller */
export const unlockedCars = (levelsDone: number): CarModel[] => CAR_MODELS.filter((m) => m.level <= Math.max(1, levelsDone));

/** Bu seviye bitince açılan model (yoksa null) */
export const carUnlockedAt = (level: number): CarModel | null => (level > 1 ? (CAR_MODELS.find((m) => m.level === level) ?? null) : null);

/** Sıradaki kilitli model */
export const nextCar = (levelsDone: number): CarModel | null => CAR_MODELS.find((m) => m.level > Math.max(1, levelsDone)) ?? null;

/** Favori arabanın nadirliğine göre seviye coin bonusu (%). Yaygın 0, nadir 3, destansı 6, efsane 10, özel 5. */
export const carBonusPct = (key: string): number => {
  const m = carByKey(key);
  if (m.special) return 5;
  return m.level < 30 ? 0 : m.level < 100 ? 3 : m.level < 200 ? 6 : 10;
};
export const withCarBonus = (coins: number, key: string): number => Math.round(coins * (1 + carBonusPct(key) / 100));

/** Koleksiyon hedefleri: açılan (normal + özel) araba sayısına göre bir kez alınan ödül */
export const COLLECTION_MILESTONES: { count: number; coins: number; gems: number }[] = [
  { count: 5, coins: 100, gems: 2 },
  { count: 10, coins: 250, gems: 5 },
  { count: 15, coins: 500, gems: 10 },
  { count: 20, coins: 1000, gems: 20 },
  { count: 25, coins: 2000, gems: 40 },
  { count: 30, coins: 2500, gems: 50 },
  { count: 35, coins: 3000, gems: 60 },
  { count: 40, coins: 4000, gems: 80 },
  { count: 47, coins: 8000, gems: 150 },
];
