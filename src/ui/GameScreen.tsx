import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, Share, StyleSheet, View } from 'react-native';
import { useReduceMotion } from './anim';
import { Text } from './Text';
import { useLayout } from './layout';
import { feel } from '../game/feel';
import {
  ComboBadge,
  ConfettiShower,
  DustPuff,
  EASE_SMOOTH,
  FlyingPassenger,
  FullBadge,
  LERP,
  NoteLabel,
  TapRing,
} from './game/Effects';
import Decor from './game/Decor';
import { playAmbience, stopAmbience } from '../game/sound';
import {
  addDockSlot,
  DOCK_MAX,
  DockLock,
  dockLocks,
  withDockSize,
  boardOne,
  capOf,
  Dir,
  evaluate,
  exitVehicle,
  freeSlots,
  initialState,
  Kind,
  lenOf,
  Level,
  occupancy,
  barrierUp,
  canExit,
  extendVip,
  isLocked,
  lockOf,
  reopen,
  vipPatienceLeft,
  BARRIER,
  Parked,
  passengersLeft,
  pathClear,
  starsFor,
  State,
  Vehicle,
} from '../core/rules';
import { hint } from '../core/solver';
import { CarModel } from '../core/garage';
import { Feature } from '../core/features';
import { MapInfo, mapReward } from '../core/maps';

const BOOSTER_ICON: Record<Booster, string> = { undo: '↶', hint: '💡', crane: '🏗', extraSlot: '＋' };
import { Booster, boosterName, ECONOMY } from '../core/monetization';
import { Key, t } from '../i18n';
import { COLORS, SYMBOLS, UI } from '../game/palette';
import { Progress, SPEED_MS, todayUTC, trustedNow } from '../game/storage';
import { addLives, MAX_LIVES, settleLives, spendLife } from '../core/lives';
import { infiniteLivesActive, payContinue } from '../game/economy';
import { GEM_COST, GEM_REWARD } from '../core/prices';
import { LivesPanel, LivesPill } from './Lives';
import { Btn, TextLink } from './kit';
import { CarStyle, carStyleFor, fxFor, RiderSkin, riderFor, stopFor, themeFor } from '../game/skins';
import { HeadFront, HeadTop, StopBand, WinFx } from './Cosmetics';
import { ICONS } from './icons';
import { Coins } from './kit';
import { useFlyCoins, ViewRef } from './FlyCoins';
import { Showcase } from './Showcase';
import { track } from '../services/analytics';
import CarArt from './CarArt';
import { HIDDEN_IMAGES, VEHICLE_IMAGES } from '../game/vehicleImages';
import { carName } from './GarageScreen';
import { carByKey, CAR_MODELS, SPECIAL_CARS, unlockedCars } from '../core/garage';
import { CABIN, DOCK_THICKEN, seatGrid } from '../game/cabin';

const ROAD = 8; // otoparkın etrafındaki yol
const LAST_CAR_BONUS: Record<string, number> = { car: 2, bus: 4, truck: 5 };
const EXIT_MS = 480; // aracın otoparktan çıkışı ve durağa girişi (hızlı ve akıcı)
const LEAVE_MS = 700; // dolan aracın duraktan ayrılışı (smoothstep y -> -90)
const BUMP_MS = 260; // önü kapalıyken sarsılma
const NOTE_KEYS = ['game.note0', 'game.note1', 'game.note2', 'game.note3', 'game.note4', 'game.note5'] as const;


export interface MonetizationApi {
  /** Ödüllü reklam: true = ödül hak edildi. Destekçi paketinde anında true. */
  watchAd(placement: string): Promise<boolean>;
  rewardedAvailable(): boolean;
  /** Günlük hak var: düğme gösterilir (reklam henüz yüklenmediyse pasif) */
  rewardedOffered(): boolean;
  openShop(): void;
}

export interface WinResult {
  stars: number;
  /** Son aracın boyutuna göre ek coin (araba +2, otobüs +4, tır +5) */
  bonusCoins?: number;
  /** Otoparktan çıkarılan araç sayısı */
  launches: number;
  /** Durakta aynı anda bekleyen en fazla araç */
  parked: number;
  /** Bu seviyede herhangi bir güçlendirici (ya da reklamla kurtarma) kullanıldı mı */
  usedHelp: boolean;
  /** Görevler için: taşınan yolcu ve yola çıkan araç türleri */
  passengers: number;
  buses: number;
  trucks: number;
  cars: number;
}

const tripStats = (level: Level) => ({
  passengers: level.queue.length,
  buses: level.vehicles.filter((v) => v.kind === 'bus').length,
  trucks: level.vehicles.filter((v) => v.kind === 'truck').length,
  cars: level.vehicles.filter((v) => v.kind === 'car').length,
});

interface Props {
  level: Level;
  /** Başlık: "Seviye 12" ya da "Günlük Otopark" */
  heading: string;
  /** Ölçüm için seviye kimliği */
  trackId: number | string;
  progress: Progress;
  update(fn: (p: Progress) => Progress): void;
  money: MonetizationApi;
  /** Yıldıza göre kazanılacak coin (ekranda gösterilir) */
  coinsFor(stars: number): number;
  /** Kazanınca bir kez: ödülü üst bileşen verir */
  onWin(r: WinResult): void;
  /** Bu seviye bitince garaja giren araba (otoparkın altında ve kazanma kartında gösterilir) */
  newCar?: CarModel | null;
  /** Bu seviye bitince tamamlanan harita (kazanma kartında ödülüyle) */
  mapDone?: MapInfo | null;
  /** Kazanma kartındaki ana düğme */
  nextLabel: string;
  onNext(): void;
  onExit(): void;
  /** Kazanma kartında ek düğme (ör. Günlük Otopark paylaş) */
  extraWinAction?: { label: string; onPress(r: WinResult): void };
  /** Baştan başlamak / yarıda bırakmak can götürür mü (öğreticide hayır) */
  lifeCost?: boolean;
  /** Tekrar oynanan (geçilmiş) seviye */
  replay?: boolean;
  /** İlk açılış öğreticisi (1. seviye) */
  tutorial?: boolean;
  onTutorialDone?(): void;
  /** Bu seviyede ilk kez görülen engel: başta tanıtım kartı */
  intro?: Feature | null;
  onIntroSeen?(f: Feature): void;
}

/** Araç stili (marketten) + renk körlüğü: her bileşene tek tek geçmemek için */
export const SkinCtx = createContext<{ car: CarStyle; rider: RiderSkin; colorBlind: boolean }>({ car: 'klasik', rider: 'klasik', colorBlind: false });

interface Moving {
  v: Vehicle;
  start: number;
  next: State;
  crane: boolean;
  targetSlot: number;
}
interface Leaving {
  key: string;
  p: Parked;
  slot: number;
  start: number;
}

export default function GameScreen(props: Props) {
  const { level, heading, trackId, progress, update, money, onNext } = props;
  const colorBlind = progress.colorBlind;
  const theme = themeFor(progress.cosmetics.theme);
  const skin = useMemo(
    () => ({ car: carStyleFor(progress.cosmetics.car), rider: riderFor(progress.cosmetics.rider), colorBlind }),
    [progress.cosmetics.car, progress.cosmetics.rider, colorBlind],
  );
  const stopSkin = stopFor(progress.cosmetics.stop);
  const { width, height, k } = useLayout();
  const [s, setS] = useState<State>(() => initialState(level));
  const [history, setHistory] = useState<State[]>([]);
  // Aynı anda yoldaki araçlar: ard arda gönderme için birden fazla olabilir
  const [movers, setMovers] = useState<Moving[]>([]);
  const inFlight = useRef(0);
  const moverTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reduceMotion = useReduceMotion();
  const lastKindRef = useRef<'car' | 'bus' | 'truck'>('car');
  const [boarding, setBoarding] = useState(false);
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [bump, setBump] = useState<{ id: number; start: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [hintId, setHintId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [tapRing, setTapRing] = useState<{ x: number; y: number; color: string; start: number } | null>(null);
  const [noteLabel, setNoteLabel] = useState<{ text: string; x: number; y: number; start: number } | null>(null);
  const [fullBadge, setFullBadge] = useState<{ x: number; y: number; start: number } | null>(null);
  const [confetti, setConfetti] = useState<{ x: number; y: number; start: number; count: number } | null>(null);
  const [comboBadge, setComboBadge] = useState<{ count: number; start: number } | null>(null);
  const [flying, setFlying] = useState<{ id: number; fromX: number; fromY: number; toX: number; toY: number; color: number; start: number }[]>([]);
  const [dockBounce, setDockBounce] = useState<{ slot: number; start: number } | null>(null);

  const lastBoardTime = useRef(0);
  const noteIndexRef = useRef(0);
  const lastFilledTime = useRef(0);
  const comboCountRef = useRef(0);
  const warnReported = useRef(false);
  /** Can gerekiyor ama yok: can paneli; ardından yapılacak iş */
  const [needLife, setNeedLife] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [craneMode, setCraneMode] = useState(false);
  const [doubled, setDoubled] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  /** Bu seviyede açılan kilitli park yerleri (seviyeden çıkana kadar açık kalır) */
  const [opened, setOpened] = useState<DockLock[]>([]);
  const [askSlot, setAskSlot] = useState<DockLock | null>(null);
  const [wonCoins, setWonCoins] = useState(0);
  // Öğretici: 0 dokun · 1 biniş · 2 önü kapalı · 3 durak sınırı · -1 bitti
  const [tut, setTut] = useState(props.tutorial ? 0 : -1);
  const tutNext = useRef<number | null>(null);
  const [introOpen, setIntroOpen] = useState<Feature | null>(props.intro ?? null);
  const freeCrane = useRef(false);
  const wonReported = useRef(false);
  const usedHelp = useRef(false);
  const stuckReported = useRef<State | null>(null);
  const onWinRef = useRef(props.onWin);
  onWinRef.current = props.onWin;
  const coinsForRef = useRef(props.coinsFor);
  coinsForRef.current = props.coinsFor;

  const busy = movers.length > 0 || boarding;
  // Ekran sallantısı: kalkışta ve girişte çok hafif (hareketi azalt / sakin modda yok)
  let shakeX = 0;
  let shakeY = 0;
  if (movers.length > 0 && !reduceMotion && progress.asmr !== 'calm') {
    let a = 0;
    for (const m of movers) {
      if (m.crane) continue;
      const e = now - m.start;
      const bump = (c: number, w: number) => Math.max(0, 1 - Math.abs(e - c) / w);
      a = Math.max(a, bump(60, 90) * 2 + bump(EXIT_MS - 60, 90) * 2.5);
    }
    shakeX = Math.sin(now / 18) * a;
    shakeY = Math.cos(now / 22) * a * 0.7;
  }

  useEffect(() => {
    track({ name: 'level_start', level: trackId, hard: !!level.hard });
  }, [level, trackId]);

  // Yerleşim: durak, otopark, güçlendiriciler ve alt banner alanı her ekrana sığar
  const availW = width - 24 - 4 - ROAD * 2;
  const bannerH = 54;
  const slotW = Math.min(68 * k, Math.floor((width - 24 - 20 - (DOCK_MAX - 1) * 6) / DOCK_MAX));
  // Durakta araçlar dik durur (burnu yukarı): koltuklar net seçilsin ama güçlendiricilere yer kalsın
  const dockCarLen = Math.round(Math.min(64 * k, (slotW - 6) * 1.15));
  const slotH = dockCarLen + 18 * k;
  const reservedH = (46 + 130 + 26 + (props.newCar ? 56 : 0) + 64 + bannerH) * k;
  // Ölçüm gelince otopark kalan boşluğa sığar: altındaki ödül kartı ve güçlendiriciler hiç taşmaz
  const [rootH, setRootH] = useState(0);
  const [lotTop, setLotTop] = useState(0);
  const [belowH, setBelowH] = useState(0);
  const fitH = rootH && lotTop && belowH ? rootH - lotTop - belowH - ROAD * 2 - 6 : height - reservedH - ROAD * 2;
  const availH = Math.max(140, Math.min(height * 0.42, fitH));
  const cs = Math.max(20, Math.min(k > 1 ? 74 : 44, Math.floor(Math.min(availW / level.w, availH / level.h))));
  const lotW = cs * level.w;
  const lotH = cs * level.h;

  useEffect(() => {
    if (progress.ambience && progress.sfx) {
      playAmbience(theme.ambience ?? 'sky');
    } else {
      stopAmbience();
    }
    return () => {
      stopAmbience();
    };
  }, [progress.ambience, progress.sfx, theme.ambience]);

  // Animasyon saati: yalnızca bir şey hareket ederken çalışır
  const animating =
    movers.length > 0 ||
    leaving.length > 0 ||
    !!bump ||
    !!tapRing ||
    !!noteLabel ||
    !!fullBadge ||
    !!confetti ||
    !!comboBadge ||
    flying.length > 0 ||
    !!dockBounce;
  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    const loop = () => {
      const tNow = Date.now();
      setNow(tNow);
      setLeaving((ls) => (ls.some((l) => tNow - l.start > LEAVE_MS) ? ls.filter((l) => tNow - l.start <= LEAVE_MS) : ls));
      setBump((b) => (b && tNow - b.start > BUMP_MS ? null : b));
      setTapRing((r) => (r && tNow - r.start > 420 ? null : r));
      setNoteLabel((n) => (n && tNow - n.start > 700 ? null : n));
      setFullBadge((f) => (f && tNow - f.start > 1300 ? null : f));
      setConfetti((c) => (c && tNow - c.start > 1100 ? null : c));
      setComboBadge((cb) => (cb && tNow - cb.start > 1900 ? null : cb));
      setFlying((fl) => (fl.some((f) => tNow - f.start > 620) ? fl.filter((f) => tNow - f.start <= 620) : fl));
      setDockBounce((db) => (db && tNow - db.start > 200 ? null : db));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [animating]);

  // Ekrandan çıkarken zamanlayıcıları temizle
  useEffect(
    () => () => {
      moverTimers.current.forEach(clearTimeout);
    },
    [],
  );

  // Yolcular tek tek biner
  const stepMs = Math.max(SPEED_MS[progress.speed], 160);
  useEffect(() => {
    if (!boarding || movers.length > 0) return;
    const id = setTimeout(() => {
      const st = boardOne(level, s);
      if (!st) {
        const ev = evaluate(level, s);
        setS(ev);
        setBoarding(false);
        if (ev.status === 'won') feel('win');
        else if (ev.status === 'stuck') feel('stuck');
        return;
      }

      const tNow = Date.now();
      if (tNow - lastBoardTime.current > 1200) {
        noteIndexRef.current = 0;
      }
      const note = noteIndexRef.current;
      noteIndexRef.current = (noteIndexRef.current + 1) % 6;
      lastBoardTime.current = tNow;

      feel('board', { note });

      const targetSlot = st.slot;
      const targetX = targetSlot * (slotW + 6) + slotW / 2;
      const targetY = 190;
      if (progress.asmr !== 'calm') {
        setNoteLabel({ text: t(NOTE_KEYS[note]), x: targetX + 18, y: targetY - 14, start: tNow });
      }

      const passengerColor = level.queue[s.qi] ?? 0;
      setFlying((prev) => [
        ...prev,
        {
          id: tNow + Math.random(),
          fromX: 58,
          fromY: 82,
          toX: targetX - 10,
          toY: targetY,
          color: passengerColor,
          start: tNow,
        },
      ]);

      if (st.departed) {
        const p = s.dock[st.slot]!;
        lastKindRef.current = p.v.kind as 'car' | 'bus' | 'truck';
        setLeaving((ls) => [...ls, { key: `${p.v.id}`, p: { ...p, filled: capOf(p.v) }, slot: st.slot, start: tNow }]);
        feel('full');

        setFullBadge({ x: targetX - 30, y: targetY - 40, start: tNow });
        const lastCar = evaluate(level, st.state).status === 'won';
        const confettiCount = !lastCar ? 0 : progress.asmr === 'max' ? 30 : progress.asmr === 'normal' ? 18 : 0;
        setConfetti({ x: targetX, y: targetY, start: tNow, count: confettiCount });

        if (tNow - lastFilledTime.current <= 2500) {
          comboCountRef.current += 1;
        } else {
          comboCountRef.current = 1;
        }
        lastFilledTime.current = tNow;

        if (comboCountRef.current >= 3 && progress.asmr !== 'calm') {
          feel('combo');
          setComboBadge({ count: comboCountRef.current, start: tNow });
        }
      }

      setS(st.state);
    }, stepMs);
    return () => clearTimeout(id);
  }, [boarding, movers.length, s, level, stepMs, progress.asmr, slotW]);

  useEffect(() => {
    const free = freeSlots(s);
    if (free > 0 && free <= 2) {
      if (!warnReported.current) {
        warnReported.current = true;
        feel('stuck');
      }
    } else {
      warnReported.current = false;
    }
  }, [s]);

  /** Biniş sırasında ekrana dokununca hepsi hemen biner */
  const skipBoarding = () => {
    if (!boarding || movers.length > 0) return;
    setFlying([]);
    let cur = s;
    for (;;) {
      const st = boardOne(level, cur);
      if (!st) break;
      if (st.departed) {
        const p = cur.dock[st.slot]!;
        setLeaving((ls) => [...ls, { key: `${p.v.id}`, p: { ...p, filled: capOf(p.v) }, slot: st.slot, start: Date.now() }]);
        feel('full');
      }
      cur = st.state;
    }
    const ev = evaluate(level, cur);
    setS(ev);
    setBoarding(false);
    if (ev.status === 'won') feel('win');
    else if (ev.status === 'stuck') feel('stuck');
  };

  // Öğretici: dokunuşun animasyonu ve binişi bitince sonraki adım
  useEffect(() => {
    if (busy || tutNext.current === null) return;
    setTut(tutNext.current);
    tutNext.current = null;
  }, [busy]);
  const finishTutorial = () => {
    setTut(-1);
    props.onTutorialDone?.();
  };
  useEffect(() => {
    if (tut >= 0 && s.status === 'won' && !busy) finishTutorial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.status, busy]);
  const tutTarget = useMemo(() => (tut === 0 || tut === 2 ? hint(level, s) : null), [tut, level, s]);

  // Kazanınca ödül bir kez verilir
  useEffect(() => {
    if (busy || s.status !== 'won' || wonReported.current) return;
    wonReported.current = true;
    const stars = starsFor(level, s);
    const base = coinsForRef.current(stars);
    const bonusCoins = base > 0 ? LAST_CAR_BONUS[lastKindRef.current] ?? 2 : 0;
    setWonCoins(base + bonusCoins);
    onWinRef.current({ bonusCoins, stars, launches: s.taps, parked: s.peak, usedHelp: usedHelp.current, ...tripStats(level) });
    track({ name: 'level_complete', level: trackId, launches: s.taps, parked: s.peak, stars });
  }, [s, busy, trackId, level]);

  useEffect(() => {
    if (busy || s.status !== 'stuck' || stuckReported.current === s) return;
    stuckReported.current = s;
    track({ name: 'level_stuck', level: trackId, launches: s.taps, overflow: true });
  }, [s, busy, trackId]);

  /** Envanterden, yoksa coin ile. İkisi de yoksa dükkanı açar. */
  const spend = (kind: Booster): boolean => {
    if (progress.boosters[kind] > 0) {
      usedHelp.current = true;
      update((p) => ({ ...p, boosters: { ...p.boosters, [kind]: p.boosters[kind] - 1 } }));
      track({ name: 'booster_used', kind, source: 'inventory' });
      return true;
    }
    const price = ECONOMY.prices[kind];
    if (progress.coins >= price) {
      usedHelp.current = true;
      update((p) => ({ ...p, coins: p.coins - price }));
      track({ name: 'booster_used', kind, source: 'coins' });
      return true;
    }
    money.openShop();
    return false;
  };

  const sRef = useRef(s);
  sRef.current = s;
  const onVehicle = (v: Vehicle, auto = false) => {
    // Araçlar yoldayken de yenisi gönderilebilir; yolcular binerken beklenir
    if (boarding) return;
    const s = sRef.current;
    if (s.status !== 'playing') return;
    if (tutTarget !== null && v.id !== tutTarget) {
      setBump({ id: v.id, start: Date.now() });
      feel('bump');
      return;
    }
    // Vinç yalnızca çıkamayan araçta harcanır; çıkabiliyorsa normal çıkış
    const crane = craneMode && !canExit(level, s, v);
    if (crane && freeSlots(s) > 0 && !freeCrane.current && !spend('crane')) return;
    const r = exitVehicle(level, s, v.id, crane);
    if (r === 'locked') {
      setBump({ id: v.id, start: Date.now() });
      setMessage(t('game.locked'));
      feel('bump');
      return;
    }
    if (r === 'blocked') {
      setBump({ id: v.id, start: Date.now() });
      setMessage(t('game.blocked'));
      feel('bump');
      return;
    }
    if (r === 'full') {
      setMessage(t('game.full'));
      feel('bump');
      return;
    }
    if (typeof r === 'string') return;

    const tNow = Date.now();
    const tapX = ROAD + (v.x + (v.dir === 'left' || v.dir === 'right' ? lenOf(v) / 2 : 0.5)) * cs;
    const tapY = ROAD + (v.y + (v.dir === 'up' || v.dir === 'down' ? lenOf(v) / 2 : 0.5)) * cs;
    setTapRing({ x: tapX, y: tapY, color: COLORS[v.color] ?? '#FF4FA3', start: tNow });

    // Otomatik giden son araç geçmişe yazılmaz: geri al, bir önceki hamleyi geri alır
    // Ard arda gönderimde geri al, serinin tamamını geri alır (ilk hamleden önceki durum)
    if (!auto && inFlight.current === 0) setHistory((h) => [...h, s]);
    setCraneMode(false);
    freeCrane.current = false;
    setHintId(null);
    setMessage(null);
    if (tut === 0) tutNext.current = 1;
    if (tut === 2) tutNext.current = 3;

    const targetSlot = Math.max(0, s.dock.indexOf(null));
    sRef.current = r;
    setS(r);
    setMovers((ms) => [...ms, { v, start: tNow, next: r, crane, targetSlot }]);
    inFlight.current += 1;
    moverTimers.current.push(
      setTimeout(() => {
        setMovers((ms) => ms.filter((m) => m.v.id !== v.id));
        setDockBounce({ slot: targetSlot, start: Date.now() });
        inFlight.current -= 1;
        if (inFlight.current <= 0) {
          inFlight.current = 0;
          setBoarding(true);
        }
      }, EXIT_MS),
    );
    feel('tap');
    feel('slide');
  };

  // Otoparkta tek araç kalınca ve yolu açıksa kendiliğinden çıkar
  useEffect(() => {
    if (busy || s.status !== 'playing' || s.lot.length !== 1) return;
    if (tut >= 0 || introOpen || confirmExit || needLife || askSlot) return;
    const v = s.lot[0];
    if (freeSlots(s) === 0 || !canExit(level, s, v)) return;
    const id = setTimeout(() => onVehicle(v, true), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, busy, tut, introOpen, confirmExit, needLife, askSlot]);

  const undo = () => {
    if (busy || history.length === 0) return;
    if (!spend('undo')) return;
    setS(withDockSize(history[history.length - 1], level.dockSize + opened.length));
    setHistory((h) => h.slice(0, -1));
    setHintId(null);
    setCraneMode(false);
    setLeaving([]);
  };

  /** Bu deneme bırakılırsa can gider mi: hamle yapılmış ve kazanılmamışsa */
  const attemptStarted = s.taps > 0 && s.status !== 'won';
  /** 1 can harca; yoksa can panelini aç */
  const payLife = (): boolean => {
    if (props.lifeCost === false || props.tutorial) return true;
    if (infiniteLivesActive(progress, trustedNow(progress))) return true;
    const next = spendLife(progress.lives, trustedNow(progress));
    if (!next) {
      setNeedLife(true);
      return false;
    }
    update((p) => ({ ...p, lives: spendLife(p.lives, trustedNow(p)) ?? p.lives }));
    return true;
  };

  const exit = () => {
    if (busy) return;
    if (attemptStarted && props.lifeCost !== false && !props.tutorial) setConfirmExit(true);
    else props.onExit();
  };

  const restart = () => {
    if (busy) return;
    if (attemptStarted && !payLife()) return;
    resetLevel();
  };

  const resetLevel = () => {
    setS(withDockSize(initialState(level), level.dockSize + opened.length));
    setHistory([]);
    setHintId(null);
    setCraneMode(false);
    setMessage(null);
    setLeaving([]);
  };

  const askHint = () => {
    if (busy || s.status !== 'playing') return;
    const id = hint(level, s);
    if (id === null) {
      setMessage(t('game.noSolution'));
      return;
    }
    if (!spend('hint')) return;
    setHintId(id);
  };

  const toggleCrane = () => {
    if (busy || s.status !== 'playing') return;
    if (!craneMode && progress.boosters.crane === 0 && progress.coins < ECONOMY.prices.crane) {
      money.openShop();
      return;
    }
    setCraneMode((v) => !v);
    setMessage(craneMode ? null : t('game.craneHint'));
  };

  // Kilitli park yerleri: reklamla ya da elmasla açılır
  const locks = dockLocks(level.dockSize, opened);
  const openSlot = (kind: DockLock) => {
    usedHelp.current = true;
    setOpened((o) => [...o, kind]);
    setS((cur) => addDockSlot(level, cur));
  };

  /** Güçlendirici (envanter ya da coin): reklamlı kilitlerden birini açar */
  const extraSlot = () => {
    if (busy || s.status === 'won' || !locks.includes('ad')) return;
    if (!spend('extraSlot')) return;
    openSlot('ad');
  };

  const unlockByAd = async () => {
    if (adBusy || !locks.includes('ad')) return;
    setAdBusy(true);
    const ok = await money.watchAd('dock_slot');
    setAdBusy(false);
    setAskSlot(null);
    if (!ok) return;
    track({ name: 'booster_used', kind: 'extraSlot', source: 'ad' });
    openSlot('ad');
  };

  const unlockByGems = () => {
    if (!locks.includes('gem')) return;
    setAskSlot(null);
    if (progress.gems < GEM_COST.continue) return money.openShop();
    update((p) => payContinue(p) ?? p);
    track({ name: 'booster_used', kind: 'extraSlot', source: 'gems' });
    openSlot('gem');
  };

  // Tıkanınca kurtarma
  const today = todayUTC();
  const rescueAdsUsed = progress.rescueAdsToday.day === today ? progress.rescueAdsToday.count : 0;
  const canRescueAd = rescueAdsUsed < ECONOMY.rescueAdsPerDay && money.rewardedOffered();
  const adReady = money.rewardedAvailable();

  const rescueByAd = async () => {
    if (adBusy) return;
    setAdBusy(true);
    const ok = await money.watchAd('rescue');
    setAdBusy(false);
    if (!ok) return;
    usedHelp.current = true;
    update((p) => ({ ...p, rescueAdsToday: { day: today, count: rescueAdsUsed + 1 } }));
    if (s.reason === 'vip') {
      track({ name: 'booster_used', kind: 'undo', source: 'ad' });
      setS((cur) => extendVip(level, cur, 2));
    } else if (s.reason === 'noMove') {
      track({ name: 'booster_used', kind: 'crane', source: 'ad' });
      freeCrane.current = true;
      setCraneMode(true);
      setMessage(t('game.craneHint'));
      setS((cur) => reopen(cur));
    }
  };

  /** Elmasla devam (VIP ek sabır): seviye başına 1 kez */
  const [gemContinued, setGemContinued] = useState(false);
  const rescueByGems = () => {
    if (gemContinued) return;
    if (progress.gems < GEM_COST.continue) return money.openShop();
    update((p) => payContinue(p) ?? p);
    setGemContinued(true);
    usedHelp.current = true;
    setS((cur) => extendVip(level, cur, 2));
  };

  /** Çıkabilecek araç kalmayınca: vinç seç (dokununca harcanır) */
  const rescueByCrane = () => {
    if (progress.boosters.crane === 0 && progress.coins < ECONOMY.prices.crane) {
      money.openShop();
      return;
    }
    setCraneMode(true);
    setMessage(t('game.craneHint'));
    setS(reopen(s));
  };

  const livesNow = settleLives(progress.lives, trustedNow(progress)).count;
  const lifeByAd = async () => {
    if (adBusy) return;
    setAdBusy(true);
    const ok = await money.watchAd('lives');
    setAdBusy(false);
    if (ok) update((p) => ({ ...p, lives: addLives(p.lives, 1, trustedNow(p)) }));
  };

  const restartByAd = async () => {
    if (adBusy) return;
    setAdBusy(true);
    const ok = await money.watchAd('lives');
    setAdBusy(false);
    if (ok) resetLevel();
  };

  const doubleCoins = async () => {
    if (adBusy || doubled) return;
    setAdBusy(true);
    const ok = await money.watchAd('double_coins');
    setAdBusy(false);
    if (!ok) return;
    setDoubled(true);
    update((p) => ({ ...p, coins: p.coins + wonCoins }));
  };

  // Görünüm
  const grid = useMemo(() => occupancy(level, s), [s, level]);
  const hiddenSet = useMemo(() => new Set(level.hidden ?? []), [level]);
  const stars = starsFor(level, s);
  const winResult = (): WinResult => ({ stars, launches: s.taps, parked: s.peak, usedHelp: usedHelp.current, ...tripStats(level) });

  const infoText = message ?? t('game.idle', { n: passengersLeft(level, s) });
  const vipLeft = vipPatienceLeft(level, s);
  const tutText = tut >= 0 ? t(`tut.${tut}` as Key) : null;
  const queueVisible = Math.max(5, Math.floor((width - 90 * k) / (25 * k)));
  const queueAll = level.queue.slice(s.qi, s.qi + queueVisible);
  // Öndeki yolcuyla aynı renkte arka arkaya bekleyenler de büyük görünür (birlikte binecekler)
  let leadRun = queueAll.length ? 1 : 0;
  while (leadRun < queueAll.length && queueAll[leadRun] === queueAll[0]) leadRun++;
  // Büyük yolcular yer kapladığı için görünen kuyruk biraz kısalır
  const queue = queueAll.slice(0, Math.max(leadRun, queueVisible - Math.ceil((leadRun - 1) * 0.35)));
  const more = passengersLeft(level, s) - queue.length;

  const boosterLabel = (k: Booster) =>
    progress.boosters[k] > 0 ? t('game.uses', { n: progress.boosters[k] }) : `● ${ECONOMY.prices[k]}`;
  const boosterBadge = (k: Booster) =>
    progress.boosters[k] > 0 ? { text: `${progress.boosters[k]}`, coin: false } : { text: `${ECONOMY.prices[k]}`, coin: true };

  return (
    <SkinCtx.Provider value={skin}>
      <Pressable style={[styles.root, { backgroundColor: theme.sky ?? theme.bg }]} onPress={skipBoarding} disabled={!boarding} onLayout={(e) => setRootH(e.nativeEvent.layout.height)}>
        <Decor decor={theme.decor ?? 'clouds'} calm={progress.asmr === 'calm'} />
        <View style={styles.header}>
          <Pressable onPress={exit} hitSlop={12} disabled={busy} style={styles.headerSide}>
            <Text style={styles.headerBtn}>{t('common.back')}</Text>
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.title}>{heading}</Text>
            {level.hard && <Text style={styles.hard}>{t('game.hardTag')}</Text>}
            {props.replay && <Text style={styles.replayTag}>{t('game.replayTag')}</Text>}
          </View>
          <View style={[styles.headerSide, { alignItems: 'flex-end', gap: 4 }]}>
            <Coins coins={progress.coins} onPress={money.openShop} />
            {props.lifeCost !== false && <LivesPill lives={progress.lives} compact onPress={() => setNeedLife(true)} />}
          </View>
        </View>

        {/* Durak: beyaz kart, köşe 24, üstte krem sıra alanı, altta araç yerleri */}
        <View style={[styles.dock, { backgroundColor: stopSkin.rail ?? '#FFFFFF', borderColor: stopSkin.railEdge ?? '#EEF2F6' }]}>
          {stopSkin.band && <StopBand colors={stopSkin.band} />}
          <View style={[styles.queue, { backgroundColor: '#FFF2CC', marginHorizontal: -10, marginTop: -4, paddingHorizontal: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 }]}>
            <View style={{ width: 24, height: 46, marginRight: 8, justifyContent: 'center' }}>
              {stopSkin.rail ? (
                <Text style={{ fontSize: 20, lineHeight: 24 }}>{stopSkin.sign}</Text>
              ) : (
                <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: '#2F6BFF', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13, lineHeight: 18 }}>P</Text>
                </View>
              )}
              <View style={{ width: 3, height: 18, backgroundColor: '#8592AD', marginLeft: 9, marginTop: 1 }} />
            </View>
            {queue.map((c, i) => (
              <View key={`${s.qi + i}`}>
                <PersonView color={c} size={(i < leadRun ? (i === 0 ? 38 : 34) : 26) * k} front={i < leadRun} vip={level.vip?.qi === s.qi + i} seed={s.qi + i} lively={i < 3 ? 2 : i < 9 ? 1 : 0} />
                {i === 0 && vipLeft !== null && (
                  <View style={[styles.vipBadge, vipLeft <= 1 && { backgroundColor: UI.danger }]}>
                    <Text style={styles.vipBadgeText}>⏳{Math.max(0, vipLeft)}</Text>
                  </View>
                )}
              </View>
            ))}
            {more > 0 && <Text style={styles.more}>+{more}</Text>}
          </View>
          <View style={styles.slots}>
            {s.dock.map((p, i) => {
              const isWarning = freeSlots(s) <= 2 && freeSlots(s) > 0 && !p;
              const isBounce = dockBounce && dockBounce.slot === i;
              const bounceScale = isBounce ? 1 + 0.08 * Math.sin(Math.min(1, (now - dockBounce.start) / 200) * Math.PI) : 1;
              return (
                <View
                  key={i}
                  style={[
                    styles.slot,
                    { width: slotW, height: slotH, borderColor: isWarning ? '#FFC21A' : '#B9C7DB' },
                    !!p && { borderStyle: 'solid', backgroundColor: theme.board, borderColor: 'transparent' },
                  ]}
                >
                  {p && !movers.some((m) => m.targetSlot === i) ? (
                    <View style={{ alignItems: 'center', transform: [{ scale: bounceScale }] }}>
                      <DockVehicle p={p} length={dockCarLen} />
                      <Text style={styles.seatCount}>
                        {p.filled}/{capOf(p.v)}
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.slotP, { color: isWarning ? '#FFC21A' : '#C9D4E5' }]}>P</Text>
                  )}
                </View>
              );
            })}
            {locks.map((kind, i) => (
              <Pressable
                key={`lock${i}`}
                disabled={busy || s.status !== 'playing'}
                onPress={() => setAskSlot(kind)}
                style={[styles.slot, styles.slotLocked, { width: slotW, height: slotH }]}
                accessibilityRole="button"
                accessibilityLabel={t('game.slotTitle')}
              >
                <Image source={ICONS.lock} style={{ width: 20, height: 20 }} />
                <Text style={styles.slotLockText}>{kind === 'ad' ? '▶' : `💎${GEM_COST.continue}`}</Text>
              </Pressable>
            ))}
            {leaving.map((l) => {
              const elapsed = now - l.start;
              const k = Math.min(1, elapsed / LEAVE_MS);
              const curY = 6 + (-90 - slotH - 6) * EASE_SMOOTH(k);
              const fade = elapsed > 600 ? 1 - Math.min(1, (elapsed - 600) / 300) : 1;
              return (
                <View
                  key={l.key}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: l.slot * (slotW + 6) + (slotW - (dockCarLen / lenOf(l.p.v)) * DOCK_THICKEN[l.p.v.kind]) / 2,
                    top: curY,
                    opacity: fade,
                  }}
                >
                  <DockVehicle p={l.p} length={dockCarLen} still />
                </View>
              );
            })}
          </View>
        </View>

        {tutText ? (
          <View style={styles.tutCard}>
            <Text style={styles.tutText}>{tutText}</Text>
            {(tut === 1 || tut === 3) && !busy && (
              <Pressable
                onPress={() => {
                  if (tut === 3) finishTutorial();
                  else setTut(s.lot.some((v) => !canExit(level, s, v, grid)) ? 2 : 3);
                }}
                style={styles.tutBtn}
                hitSlop={8}
              >
                <Text style={styles.tutBtnText}>{t('tut.ok')}</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <CarArt model={carByKey(progress.favoriteCar)} width={40} />
            <Text style={styles.info}>{infoText}</Text>
          </View>
        )}

        {/* Otopark: pastel asfalt, beyaz 3pt çerçeve, köşe 22 */}
        <View onLayout={(e) => setLotTop(e.nativeEvent.layout.y)} style={{ transform: [{ translateX: shakeX }, { translateY: shakeY }], alignSelf: 'stretch', alignItems: 'center', backgroundColor: theme.board, borderRadius: 22, borderWidth: 3, borderColor: '#FFFFFF', shadowColor: UI.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, overflow: 'hidden' }}>
        <View style={{ width: lotW + ROAD * 2, height: lotH + ROAD * 2 }}>
          <View style={{ position: 'absolute', left: ROAD, top: ROAD, width: lotW, height: lotH, backgroundColor: theme.board }}>
            {/* Satır çizgileri */}
            {Array.from({ length: level.h + 1 }, (_, row) => (
              <View
                key={`line-${row}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: row * cs,
                  width: lotW,
                  height: 2,
                  backgroundColor: 'rgba(255,255,255,0.55)',
                }}
              />
            ))}
            {/* Ortada sarı kesik şerit */}
            <View
              style={{
                position: 'absolute',
                left: Math.round(lotW / 2) - 1,
                top: 0,
                width: 2,
                height: lotH,
                borderStyle: 'dashed',
                borderWidth: 1,
                borderColor: '#FFD23F',
              }}
            />
          </View>
          {(level.barriers ?? []).map((b) =>
            barrierUp(b, s) ? (
              <BarrierView key={`b${b.cell}`} left={ROAD + (b.cell % level.w) * cs} top={ROAD + Math.floor(b.cell / level.w) * cs} cs={cs} n={b.need - s.departed} />
            ) : null,
          )}
          {s.lot.map((v) => {
            const clear = pathClear(level, s, v, grid);
            const lock = isLocked(level, s, v.id) ? lockOf(level, v.id) : undefined;
            let dx = 0;
            let dy = 0;
            if (bump?.id === v.id) {
              const k = (now - bump.start) / BUMP_MS;
              const amp = Math.sin(k * Math.PI * 3) * (1 - k) * cs * 0.12;
              [dx, dy] = offset(v.dir, amp);
            }
            return (
              <LotVehicle
                key={v.id}
                v={v}
                cs={cs}
                dx={dx}
                dy={dy}
                hidden={hiddenSet.has(v.id) && !clear}
                lockKey={lock?.key}
                highlight={hintId === v.id || (craneMode && (!clear || !!lock))}
                onPress={() => onVehicle(v)}
              />
            );
          })}
          {tutTarget !== null && !busy && (() => {
            const v = s.lot.find((x) => x.id === tutTarget);
            if (!v) return null;
            const n = lenOf(v);
            const hor = v.dir === 'left' || v.dir === 'right';
            return <Pointer x={ROAD + (v.x + (hor ? n / 2 : 0.5)) * cs} y={ROAD + (v.y + (hor ? 0.5 : n / 2)) * cs} size={cs} />;
          })()}
          {movers.map((moving) => (
            <View key={`mv${moving.v.id}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
              {(() => {
                const elapsed = now - moving.start;
                const v = moving.v;
                const hor = v.dir === 'left' || v.dir === 'right';
                const n = lenOf(v);
                const origX = ROAD + v.x * cs;
                const origY = ROAD + v.y * cs;

                // Aracın kendi yönüne doğru çıkış noktası
                const driveOutX =
                  v.dir === 'right'
                    ? ROAD + lotW + 10
                    : v.dir === 'left'
                      ? ROAD - n * cs - 10
                      : origX;
                const driveOutY =
                  v.dir === 'down'
                    ? ROAD + lotH + 10
                    : v.dir === 'up'
                      ? -n * cs - 10
                      : origY;

                const dockTargetX = ROAD + (level.w / 2) * cs - (hor ? (n * cs) / 2 : cs / 2);
                const dockTargetY = -cs * 1.4;

                let curX = origX;
                let curY = origY;
                let scale = 1.0;

                if (moving.crane) {
                  const k = EASE_SMOOTH(Math.min(1, elapsed / EXIT_MS));
                  curX = LERP(origX, dockTargetX, k);
                  curY = LERP(origY, dockTargetY, k);
                  scale = LERP(1.0, 1.28, Math.sin(k * Math.PI));
                } else if (elapsed < 260) {
                  // Aşama 1: Araba kendi yönünde hızla yola çıkar
                  const k = EASE_SMOOTH(elapsed / 260);
                  curX = LERP(origX, driveOutX, k);
                  curY = LERP(origY, driveOutY, k);
                } else {
                  // Aşama 2: Çıkıştan yukarı durağa doğru akıcı süzülme
                  const k = EASE_SMOOTH(Math.min(1, (elapsed - 260) / (EXIT_MS - 260)));
                  curX = LERP(driveOutX, dockTargetX, k);
                  curY = LERP(driveOutY, dockTargetY, k);
                  scale = LERP(1.0, 1.18, k);
                }

                // Arka tekerlek noktası (yöne göre)
                const rearOffset = (kProgress: number) => {
                  const px = LERP(origX, driveOutX, kProgress);
                  const py = LERP(origY, driveOutY, kProgress);
                  if (v.dir === 'right') return { x: px + 4, y: py + cs * 0.5 };
                  if (v.dir === 'left') return { x: px + n * cs - 4, y: py + cs * 0.5 };
                  if (v.dir === 'down') return { x: px + cs * 0.5, y: py + 4 };
                  return { x: px + cs * 0.5, y: py + n * cs - 4 };
                };

                const dustPuffs = [];
                const puffCount = moving.crane ? 0 : progress.asmr === 'max' ? 5 : progress.asmr === 'normal' ? 3 : 0;
                for (let i = 0; i < puffCount; i++) {
                  const pStart = moving.start + i * 50;
                  const pElapsed = now - pStart;
                  if (pElapsed >= 0 && pElapsed <= 450) {
                    const pK = EASE_SMOOTH(Math.min(1, (i * 50) / 260));
                    const pos = rearOffset(pK);
                    const jitter = (i % 2 ? 1 : -1) * 5;
                    dustPuffs.push(
                      <DustPuff
                        key={`puff-${i}`}
                        x={pos.x + (hor ? 0 : jitter)}
                        y={pos.y + (hor ? jitter : 0)}
                        now={now}
                        start={pStart}
                      />,
                    );
                  }
                }

                // Efektler: kayma, lastik izi, hız çizgileri, girişte parıltı (hareketi azalt / sakin modda yok)
                const fx = !moving.crane && !reduceMotion && progress.asmr !== 'calm';
                const sgn = v.dir === 'right' || v.dir === 'down' ? 1 : -1;
                const kk = Math.min(1, elapsed / EXIT_MS);
                const drift = fx ? Math.sin(Math.min(1, elapsed / 400) * Math.PI) * 7 * sgn : 0;
                const fxNodes: React.ReactNode[] = [];
                if (fx) {
                  // lastik izi: çıkış yolu boyunca, solarak
                  const skidA = Math.max(0, 1 - Math.max(0, elapsed - 260) / 500) * 0.35;
                  if (skidA > 0) {
                    const sx = Math.min(origX, driveOutX);
                    const sy = Math.min(origY, driveOutY);
                    [0.28, 0.72].forEach((o, i) => {
                      fxNodes.push(
                        <View
                          key={`skid${i}`}
                          style={{
                            position: 'absolute',
                            left: hor ? sx + (v.dir === 'right' ? 0 : n * cs) : sx + cs * o,
                            top: hor ? sy + cs * o : sy + (v.dir === 'down' ? 0 : n * cs),
                            width: hor ? Math.abs(driveOutX - origX) : 2,
                            height: hor ? 2 : Math.abs(driveOutY - origY),
                            backgroundColor: '#1A1D26',
                            opacity: skidA,
                          }}
                        />,
                      );
                    });
                  }
                  // hız çizgileri: aracın arkasında
                  const lineA = elapsed < EXIT_MS ? Math.min(1, elapsed / 80) * (1 - kk * 0.6) : 0;
                  [0.2, 0.5, 0.8].forEach((o, i) => {
                    const len = 22 + i * 8;
                    const bx = hor ? (v.dir === 'right' ? curX - len - 4 : curX + n * cs + 4) : curX + cs * o;
                    const by = hor ? curY + cs * o : v.dir === 'down' ? curY - len - 4 : curY + n * cs + 4;
                    fxNodes.push(
                      <View
                        key={`spd${i}`}
                        style={{
                          position: 'absolute',
                          left: bx,
                          top: by,
                          width: hor ? len : 2,
                          height: hor ? 2 : len,
                          borderRadius: 1,
                          backgroundColor: '#FFFFFF',
                          opacity: lineA * 0.75,
                        }}
                      />,
                    );
                  });
                  // turbo alevi: kalkışta aracın arkasında turuncu-sarı alev
                  if (elapsed < 300) {
                    const fa = 1 - elapsed / 300;
                    const fl = (10 + 8 * Math.abs(Math.sin(elapsed / 25))) * (0.6 + fa * 0.4);
                    [['#FF7A1A', 8, 1], ['#FFD23F', 4, 0.6]].forEach(([col, th, sc], i) => {
                      const th2 = th as number;
                      const ln = fl * (sc as number);
                      fxNodes.push(
                        <View
                          key={`flame${i}`}
                          style={{
                            position: 'absolute',
                            left: hor ? (v.dir === 'right' ? curX - ln : curX + n * cs) : curX + cs * 0.5 - th2 / 2,
                            top: hor ? curY + cs * 0.5 - th2 / 2 : v.dir === 'down' ? curY - ln : curY + n * cs,
                            width: hor ? ln : th2,
                            height: hor ? th2 : ln,
                            borderRadius: 4,
                            backgroundColor: col as string,
                            opacity: 0.9 * fa,
                          }}
                        />,
                      );
                    });
                  }
                  // girişte parıltı
                  if (elapsed > EXIT_MS - 220) {
                    const fk = Math.min(1, (elapsed - (EXIT_MS - 220)) / 220);
                    const r = 14 + fk * 34;
                    fxNodes.push(
                      <View
                        key="flash"
                        style={{ position: 'absolute', left: dockTargetX + (hor ? (n * cs) / 2 : cs / 2) - r, top: dockTargetY + (hor ? cs : n * cs) / 2 - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: '#FFFFFF', opacity: 0.55 * (1 - fk) }}
                      />,
                    );
                  }
                }

                return (
                  <>
                    {fxNodes}
                    {dustPuffs}
                    <View
                      style={{
                        position: 'absolute',
                        left: curX,
                        top: curY,
                        transform: [{ scale }, { rotate: `${drift}deg` }],
                      }}
                    >
                      <LotVehicle v={v} cs={cs} dx={0} dy={0} />
                    </View>
                  </>
                );
              })()}
            </View>
          ))}
        </View>
        </View>

        <View style={{ flex: 1 }} />

        <View onLayout={(e) => setBelowH(e.nativeEvent.layout.height)}>
        {props.newCar && s.status !== 'won' && (() => {
          // Kilitli ödül: yolcular bindikçe çubuk dolar; seviye bitince kilit açılır
          const total = level.queue.length;
          const pct = total ? Math.min(0.99, (total - passengersLeft(level, s)) / total) : 0;
          return (
            <View style={styles.prize}>
              <View>
                <CarArt model={props.newCar} width={72} silhouette />
                <Image source={ICONS.lock} style={styles.prizeLock} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.prizeText}>{t('game.prizeLocked')}</Text>
                <View style={styles.prizeBar}>
                  <View style={[styles.prizeFill, { width: `${Math.max(4, pct * 100)}%` }]} />
                  <Text style={styles.prizePct}>%{Math.floor(pct * 100)}</Text>
                </View>
              </View>
            </View>
          );
        })()}

        <View style={styles.toolbar}>
          <Tool icon="↶" label={boosterName('undo')} badge={boosterBadge('undo')} disabled={history.length === 0 || busy || s.status === 'won'} onPress={undo} />
          <Tool icon="💡" label={boosterName('hint')} badge={boosterBadge('hint')} disabled={busy || s.status !== 'playing'} onPress={askHint} />
          <Tool icon="🏗" label={boosterName('crane')} badge={boosterBadge('crane')} active={craneMode} disabled={busy || s.status !== 'playing'} onPress={toggleCrane} />
          <Tool icon="＋" label={boosterName('extraSlot')} badge={boosterBadge('extraSlot')} disabled={busy || s.status !== 'playing' || !locks.includes('ad')} onPress={extraSlot} />
          <Tool icon="↻" label={t('game.restart')} disabled={busy} onPress={restart} />
        </View>
        </View>

        {introOpen && (
          <Overlay>
            <Text style={styles.introTag}>{t('intro.new')}</Text>
            <Text style={styles.overTitle}>{t(`intro.${introOpen}.title` as Key)}</Text>
            <View style={{ marginVertical: 18, alignItems: 'center', justifyContent: 'center', minHeight: 70 }}>
              <IntroPicture f={introOpen} />
            </View>
            <Text style={[styles.overSub, { fontSize: 15 }]}>{t(`intro.${introOpen}.desc` as Key)}</Text>
            <View style={{ height: 10 }} />
            <Btn
              label={t('intro.ok')}
              primary
              onPress={() => {
                props.onIntroSeen?.(introOpen);
                setIntroOpen(null);
              }}
            />
          </Overlay>
        )}
        {!busy && s.status === 'won' && (
          <Overlay>
            <FinishCar model={carByKey(progress.favoriteCar)} width={width} />
            <Text style={styles.overTitle}>{stars === 3 ? t('game.perfect') : t('game.done')}</Text>
            <Text style={styles.stars}>
              {'★'.repeat(stars)}
              <Text style={{ color: UI.panelHi }}>{'★'.repeat(3 - stars)}</Text>
            </Text>
            <Text style={styles.overSub}>{t('game.summary', { n: s.taps, peak: s.peak })}</Text>
            {props.newCar && (
              <View style={styles.newCar}>
                <Text style={styles.newCarTitle}>🔓 {t('game.newCar')}</Text>
                <Showcase model={props.newCar} width={200} glow={UI.gold} />
                <Text style={styles.newCarName}>{carName(props.newCar.key)}</Text>
                <Pressable
                  hitSlop={8}
                  onPress={() =>
                    props.newCar &&
                    Share.share({ message: t('garage.shareMsg', { name: carName(props.newCar.key), a: unlockedCars(progress.level).length, b: CAR_MODELS.length + SPECIAL_CARS.length }) }).catch(() => {})
                  }
                >
                  <Text style={styles.inShowcase}>↗ {t('garage.share')}</Text>
                </Pressable>
                <Text style={styles.mapChip}>💎 +{GEM_REWARD.newCar}</Text>
                {progress.favoriteCar === props.newCar.key ? (
                  <Text style={styles.inShowcase}>✓ {t('game.inShowcase')}</Text>
                ) : (
                  <Pressable
                    onPress={() => props.newCar && update((p) => ({ ...p, favoriteCar: props.newCar!.key, seenCars: [...new Set([...p.seenCars, props.newCar!.key])] }))}
                    style={({ pressed }) => [styles.showcaseBtn, pressed && { transform: [{ scale: 0.96 }] }]}
                  >
                    <Text style={styles.showcaseBtnText}>⭐ {t('game.toShowcase')}</Text>
                  </Pressable>
                )}
              </View>
            )}
            {props.mapDone && (
              <View style={[styles.newCar, { borderWidth: 2, borderColor: props.mapDone.color }]}>
                <Text style={styles.newCarTitle}>
                  {props.mapDone.icon} {t('game.mapDone')}
                </Text>
                <View style={styles.mapChips}>
                  <Text style={styles.mapChip}>● {mapReward(props.mapDone.index).coins}</Text>
                  <Text style={styles.mapChip}>💎 {mapReward(props.mapDone.index).gems}</Text>
                  {(Object.keys(mapReward(props.mapDone.index).boosters) as Booster[]).map((k) => (
                    <Text key={k} style={styles.mapChip}>
                      {BOOSTER_ICON[k]} {mapReward(props.mapDone!.index).boosters[k]}
                    </Text>
                  ))}
                </View>
              </View>
            )}
            {wonCoins > 0 && <WonCoins text={t('game.reward', { n: doubled ? wonCoins * 2 : wonCoins })} amount={wonCoins} />}
            {wonCoins > 0 && !doubled && money.rewardedOffered() && (
              <Btn label={adReady ? t('game.adDouble', { n: wonCoins * 2 }) : t('game.adLoading')} gold loading={adBusy} disabled={!adReady} onPress={doubleCoins} />
            )}
            <Btn label={props.nextLabel} primary disabled={adBusy} onPress={onNext} />
            {props.extraWinAction && <Btn label={props.extraWinAction.label} onPress={() => props.extraWinAction!.onPress(winResult())} />}
            {props.nextLabel !== t('common.home') && <TextLink label={t('common.home')} onPress={props.onExit} />}
          </Overlay>
        )}
        {!busy && s.status === 'won' && <WinFx kind={fxFor(progress.cosmetics.fx)} width={width} height={height} />}
        {!busy && s.status === 'stuck' && (
          <Overlay>
            <Text style={styles.overTitle}>{t('game.stuck')}</Text>
            <Text style={styles.overSub}>
              {s.reason === 'vip' ? t('game.stuckVip') : s.reason === 'noMove' ? t('game.stuckNoMove') : t('game.stuckFull')}
            </Text>
            <View style={{ height: 8 }} />
            {s.reason !== 'full' && canRescueAd && (
              <Btn label={!adReady ? t('game.adLoading') : s.reason === 'vip' ? t('game.rescueVipAd') : t('game.rescueCraneAd')} gold loading={adBusy} disabled={!adReady} onPress={rescueByAd} />
            )}
            {s.reason === 'full' && locks.includes('ad') && money.rewardedOffered() && (
              <Btn label={adReady ? t('game.rescueAd') : t('game.adLoading')} gold loading={adBusy} disabled={!adReady} onPress={unlockByAd} />
            )}
            {s.reason === 'full' && locks.includes('gem') && (
              <Btn label={`💎  ${t('game.continueGems', { n: GEM_COST.continue })}`} primary onPress={unlockByGems} />
            )}
            {s.reason === 'vip' && !gemContinued && (
              <Btn label={`💎  ${t('game.vipGems', { n: GEM_COST.continue })}`} primary onPress={rescueByGems} />
            )}
            {s.reason === 'full' && locks.includes('ad') && (
              <Btn label={t('game.rescueSpend', { cost: boosterLabel('extraSlot') })} onPress={extraSlot} />
            )}
            {props.lifeCost !== false && !props.tutorial && money.rewardedOffered() && (
              // Can eksikse +1 can; canlar doluysa reklamla can kaybetmeden baştan başla
              <Btn
                label={!adReady ? t('game.adLoading') : livesNow < MAX_LIVES ? t('lives.ad') : t('lives.adRestart')}
                loading={adBusy}
                disabled={!adReady}
                onPress={livesNow < MAX_LIVES ? lifeByAd : restartByAd}
              />
            )}
            {s.reason === 'noMove' && (
              <Btn label={t('game.rescueCrane', { cost: boosterLabel('crane') })} primary onPress={rescueByCrane} />
            )}
            <Btn label={t('game.undoCost', { cost: boosterLabel('undo') })} onPress={undo} />
            <Btn label={`${t('game.restartFull')}${props.lifeCost !== false && !props.tutorial ? '  ·  -1 ❤' : ''}`} onPress={restart} />
            <TextLink label={t('common.home')} onPress={exit} />
          </Overlay>
        )}
        {askSlot && (
          <Overlay>
            <Text style={styles.overTitle}>{t('game.slotTitle')}</Text>
            <Text style={styles.overSub}>{askSlot === 'ad' && !money.rewardedAvailable() ? t('game.adNone') : t('game.slotBody')}</Text>
            <View style={{ height: 8 }} />
            {askSlot === 'ad' ? (
              <Btn label={t('game.rescueAd')} gold loading={adBusy} disabled={!money.rewardedAvailable()} onPress={unlockByAd} />
            ) : (
              <Btn label={`💎  ${t('game.continueGems', { n: GEM_COST.continue })}`} primary onPress={unlockByGems} />
            )}
            <TextLink label={t('common.notNow')} onPress={() => setAskSlot(null)} />
          </Overlay>
        )}
        {confirmExit && (
          <Overlay>
            <Text style={styles.overTitle}>{t('lives.exitTitle')}</Text>
            <Text style={styles.overSub}>{t('lives.exitSub')}</Text>
            <View style={{ height: 8 }} />
            <Btn label={t('lives.keepPlaying')} primary onPress={() => setConfirmExit(false)} />
            <Btn
              label={t('lives.exitAnyway')}
              onPress={() => {
                setConfirmExit(false);
                update((p) => (infiniteLivesActive(p, trustedNow(p)) ? p : { ...p, lives: spendLife(p.lives, trustedNow(p)) ?? p.lives }));
                props.onExit();
              }}
            />
          </Overlay>
        )}
        {needLife && (
          <Overlay>
            <LivesPanel
              progress={progress}
              update={update}
              adAvailable={money.rewardedAvailable()}
              watchAd={() => money.watchAd('lives')}
              onShop={money.openShop}
              onClose={() => setNeedLife(false)}
            />
          </Overlay>
        )}

        {/* ASMR Efektleri */}
        {tapRing && <TapRing x={tapRing.x} y={tapRing.y} color={tapRing.color} now={now} start={tapRing.start} />}
        {noteLabel && <NoteLabel text={noteLabel.text} x={noteLabel.x} y={noteLabel.y} now={now} start={noteLabel.start} />}
        {fullBadge && <FullBadge x={fullBadge.x} y={fullBadge.y} now={now} start={fullBadge.start} />}
        {confetti && <ConfettiShower x={confetti.x} y={confetti.y} now={now} start={confetti.start} count={confetti.count} />}
        {comboBadge && <ComboBadge count={comboBadge.count} now={now} start={comboBadge.start} />}
        {flying.map((f) => (
          <FlyingPassenger
            key={f.id}
            fromX={f.fromX}
            fromY={f.fromY}
            toX={f.toX}
            toY={f.toY}
            color={f.color}
            size={34 * k}
            now={now}
            start={f.start}
          />
        ))}
      </Pressable>
    </SkinCtx.Provider>
  );
}

function offset(d: Dir, k: number): [number, number] {
  if (d === 'right') return [k, 0];
  if (d === 'left') return [-k, 0];
  if (d === 'down') return [0, k];
  return [0, -k];
}

/** Otoparktaki araç: ızgaradaki yerine oturur, dokunulabilir */
function LotVehicle(props: {
  v: Vehicle;
  cs: number;
  dx?: number;
  dy?: number;
  hidden?: boolean;
  highlight?: boolean;
  lockKey?: number;
  fade?: number;
  onPress?: () => void;
}) {
  const { v, cs } = props;
  const n = lenOf(v);
  const hor = v.dir === 'left' || v.dir === 'right';
  const pad = 0; // görselin kendi kenar payı var
  const w = (hor ? n : 1) * cs;
  const h = (hor ? 1 : n) * cs;
  const body = (
    <View
      style={{
        width: w - pad * 2,
        height: h - pad * 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <VehicleView v={v} length={n * cs - pad * 2} thickness={cs - pad * 2} hidden={props.hidden} highlight={props.highlight} />
      {props.lockKey !== undefined && <LockBadge color={props.lockKey} size={Math.round(cs * 0.56)} />}
    </View>
  );
  return (
    <View
      style={{
        position: 'absolute',
        left: ROAD + v.x * cs + pad + (props.dx ?? 0),
        top: ROAD + v.y * cs + pad + (props.dy ?? 0),
        opacity: props.fade ?? 1,
      }}
    >
      {props.onPress ? (
        <Pressable onPress={props.onPress} hitSlop={2} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
          {body}
        </Pressable>
      ) : (
        body
      )}
    </View>
  );
}

const ROT: Record<Dir, string> = { right: '0deg', down: '90deg', left: '180deg', up: '270deg' };

/**
 * Üstten görünüş araç. Önce sağa bakan yatay araç çizilir (length x thickness),
 * sonra yönüne döndürülür. Dikey araçlarda dış kutu thickness x length olur.
 */
export function VehicleView(props: {
  v: Pick<Vehicle, 'kind' | 'color' | 'dir'>;
  length: number;
  thickness: number;
  hidden?: boolean;
  highlight?: boolean;
  style?: CarStyle;
}) {
  const ctx = useContext(SkinCtx);
  const style = props.style ?? ctx.car;
  const { length: L, thickness: T, v } = props;
  const hor = v.dir === 'left' || v.dir === 'right';
  // Çizimler sağa bakan yatay araç: önce o çizilir, sonra yönüne döndürülür
  const source = props.hidden
    ? HIDDEN_IMAGES[v.kind]
    : (VEHICLE_IMAGES[v.kind][style] ?? VEHICLE_IMAGES[v.kind].klasik)[v.color] ?? VEHICLE_IMAGES[v.kind].klasik[0];
  return (
    <View style={{ width: hor ? L : T, height: hor ? T : L, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={source} style={{ width: L, height: T, transform: [{ rotate: ROT[v.dir] }] }} resizeMode="stretch" />
      {props.highlight && <View pointerEvents="none" style={[styles.hl, { borderRadius: T * 0.3 }]} />}
      {props.hidden && (
        <View style={styles.centerAbs} pointerEvents="none">
          <Text style={{ color: UI.text, fontWeight: '900', fontSize: T * 0.5 }}>?</Text>
        </View>
      )}
      {!props.hidden && ctx.colorBlind && (
        <View style={styles.centerAbs} pointerEvents="none">
          <Text style={styles.cbSymbol}>{SYMBOLS[v.color]}</Text>
        </View>
      )}
    </View>
  );
}

const abs = { position: 'absolute' as const };

/**
 * Duraktaki araç: dik durur. Tavan ve koltuklar araç görselinde (bütün araçlar üstü açık);
 * burada yalnız binen yolcular koltuklarının üstüne tepeden çizilir.
 */
export function DockVehicle({ p, length: L, still }: { p: Parked; length: number; still?: boolean }) {
  const T = (L / lenOf(p.v)) * DOCK_THICKEN[p.v.kind];
  const box = CABIN[p.v.kind];
  const cap = capOf(p.v);
  const g = seatGrid(cap);
  const cw = (box.x1 - box.x0) * L;
  const ch = (box.y1 - box.y0) * T;
  const pad = Math.max(2, ch * 0.08);
  const cellW = (cw - pad * 2) / g.cols;
  const cellH = (ch - pad * 2) / g.rows;
  const seat = Math.max(4, Math.min(cellW, cellH) * 0.84);
  const filled = new Set(g.order.slice(0, p.filled).map((o) => `${o.col},${o.row}`));
  return (
    <View style={{ width: T, height: L }}>
     <View style={{ position: 'absolute', width: L, height: T, left: (T - L) / 2, top: (L - T) / 2, transform: [{ rotate: '-90deg' }] }}>
      <VehicleView v={{ ...p.v, dir: 'right' }} length={L} thickness={T} />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: box.x0 * L,
          top: box.y0 * T,
          width: cw,
          height: ch,
          padding: pad,
          flexDirection: 'row',
        }}
      >
        {Array.from({ length: g.cols }, (_, c) => (
          <View key={c} style={{ width: cellW, height: cellH * g.rows }}>
            {Array.from({ length: g.rows }, (_, r) => (
              <View key={r} style={{ width: cellW, height: cellH, alignItems: 'center', justifyContent: 'center' }}>
                {filled.has(`${c},${r}`) && <RiderTop color={p.v.color} size={seat} still={still} />}
              </View>
            ))}
          </View>
        ))}
      </View>
     </View>
    </View>
  );
}

/** Koltuktaki yolcu, tepeden: renkli omuzlar + kafa. Koltuğa otururken küçük bir "pat" animasyonu. */
export function RiderTop({ color, size, still }: { color: number; size: number; still?: boolean }) {
  const ctx = useContext(SkinCtx);
  const a = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    Animated.spring(a, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }).start();
  }, [a, still]);
  const scale = a.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] });
  return (
    <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: a, transform: [{ scale }] }}>
      <View
        style={{
          position: 'absolute',
          width: size * 0.62,
          height: size,
          borderRadius: size * 0.31,
          backgroundColor: COLORS[color],
          borderWidth: 1,
          borderColor: '#FFFFFF',
        }}
      />
      <HeadTop skin={ctx.rider} s={size * 0.5} />
    </Animated.View>
  );
}

/** Piksel yolcu: kafa + renkli gövde */
/** Kazanma kartındaki "+N coin": coinler buradan sayaca uçar */
function WonCoins({ text, amount }: { text: string; amount: number }) {
  const fly = useFlyCoins();
  const ref = useRef<ViewRef>(null);
  useEffect(() => {
    const id = setTimeout(() => fly?.fly(ref.current, amount), 450);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View ref={ref} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
      <Image source={ICONS.coin} style={{ width: 28, height: 28 }} />
      <Text style={styles.reward}>{text}</Text>
    </View>
  );
}

/** Bekleyen yolcunun hafif canlılığı: nefes, ara sıra yana bakış. `lively` 0 = durağan, 1 = canlı, 2 = daha canlı. */
function IdleWrap({ lively, seed, children }: { lively: number; seed: number; children: React.ReactNode }) {
  const still = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!lively || still) return;
    const ms = 900 + (seed % 5) * 140 - lively * 120;
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const t0 = setTimeout(() => breathe.start(), (seed % 7) * 130);
    let alive = true;
    let t1: ReturnType<typeof setTimeout>;
    const look = () => {
      if (!alive) return;
      const d = seed % 2 ? 1 : -1;
      Animated.sequence([
        Animated.timing(tilt, { toValue: d, duration: 180, useNativeDriver: true }),
        Animated.delay(450),
        Animated.timing(tilt, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start(() => {
        t1 = setTimeout(look, 2200 + ((seed * 733) % 2600) / lively);
      });
    };
    t1 = setTimeout(look, 1200 + (seed % 6) * 450);
    return () => {
      alive = false;
      clearTimeout(t0);
      clearTimeout(t1);
      breathe.stop();
      v.setValue(0);
      tilt.setValue(0);
    };
  }, [lively, still, seed, v, tilt]);
  if (!lively || still) return <>{children}</>;
  return (
    <Animated.View
      style={{
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -1.2 * lively] }) },
          { rotate: tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function PersonView({ color, size, front, vip, lively = 0, seed }: { color: number; size: number; front?: boolean; vip?: boolean; lively?: number; seed?: number }) {
  const ctx = useContext(SkinCtx);
  const head = size * 0.38;
  return (
    <IdleWrap lively={lively} seed={seed ?? 0}>
    <View style={{ width: size * 0.62, height: size, alignItems: 'center' }}>
      {vip && (
        <Text style={{ position: 'absolute', top: -size * 0.42, fontSize: size * 0.36, zIndex: 2 }} accessibilityLabel="VIP">
          👑
        </Text>
      )}
      <HeadFront skin={ctx.rider} s={head} front={front} seed={seed} />
      <View
        style={{
          marginTop: 1,
          width: size * 0.58,
          height: size * 0.56,
          borderTopLeftRadius: size * 0.2,
          borderTopRightRadius: size * 0.2,
          borderBottomLeftRadius: 2,
          borderBottomRightRadius: 2,
          backgroundColor: COLORS[color],
          borderWidth: front ? 1.5 : 0,
          borderColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {ctx.colorBlind && <Text style={{ fontSize: size * 0.28, fontWeight: '900', color: 'rgba(18,20,28,0.8)' }}>{SYMBOLS[color]}</Text>}
      </View>
    </View>
    </IdleWrap>
  );
}

/** Kilitli aracın üstündeki rozet: anahtar renginde daire + kilit */
function LockBadge({ color, size }: { color: number; size: number }) {
  const ctx = useContext(SkinCtx);
  return (
    <View pointerEvents="none" style={[styles.centerAbs]}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: COLORS[color],
          borderWidth: 2,
          borderColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: size * 0.5 }}>{ctx.colorBlind ? SYMBOLS[color] : '🔒'}</Text>
      </View>
    </View>
  );
}

/** Bariyer: sarı-siyah blok, kalkmasına kaç araç kaldığını gösterir */
function BarrierView({ left, top, cs, n }: { left: number; top: number; cs: number; n: number }) {
  const pad = Math.max(3, cs * 0.1);
  const stripes = 4;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: left + pad, top: top + pad, width: cs - pad * 2, height: cs - pad * 2 }}>
      <View style={{ flex: 1, borderRadius: 6, overflow: 'hidden', borderWidth: 2, borderColor: '#1A1D26', flexDirection: 'row' }}>
        {Array.from({ length: stripes }, (_, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? '#1A1D26' : '#FFD23F' }} />
        ))}
      </View>
      <View style={[styles.centerAbs]}>
        <View style={styles.barrierCount}>
          <Text style={styles.barrierCountText}>{n}</Text>
        </View>
      </View>
    </View>
  );
}

/** Öğreticide hedef araç: nabız gibi atan halka + parmak */
function Pointer({ x, y, size }: { x: number; y: number; size: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 650, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 650, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  const r = size * 0.9;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - r / 2, top: y - r / 2, width: r, height: r }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          borderRadius: r,
          borderWidth: 3,
          borderColor: UI.accent,
          opacity: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }),
          transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.25] }) }],
        }}
      />
      <Animated.Text
        style={{
          position: 'absolute',
          left: r * 0.45,
          top: r * 0.45,
          fontSize: size * 0.7,
          transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.15] }) }],
        }}
      >
        👆
      </Animated.Text>
    </View>
  );
}

/** Tanıtım kartındaki küçük resim */
function IntroPicture({ f }: { f: Feature }) {
  if (f === 'barrier') return <BarrierView left={0} top={0} cs={64} n={3} />;
  if (f === 'vip')
    return (
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end', paddingTop: 16 }}>
        <PersonView color={5} size={40} vip front />
        <PersonView color={0} size={30} />
        <PersonView color={3} size={30} />
      </View>
    );
  const v = { kind: 'car' as const, color: f === 'lock' ? 7 : 3, dir: 'right' as const };
  return (
    <View>
      <VehicleView v={v} length={112} thickness={56} hidden={f === 'hidden'} />
      {f === 'lock' && <LockBadge color={2} size={34} />}
    </View>
  );
}

/** Alttaki araç kartı (Glugo'daki gibi): simge + ad, sağ üstte hak sayısı ya da coin fiyatı */
function Tool(props: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  badge?: { text: string; coin: boolean };
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [styles.tool, props.active && { borderColor: UI.accent }, { opacity: props.disabled ? 0.4 : pressed ? 0.75 : 1 }]}
    >
      <Text style={styles.toolIcon}>{props.icon}</Text>
      <Text style={styles.toolText} numberOfLines={1}>
        {props.label}
      </Text>
      {props.badge && (
        <View style={[styles.badge, props.badge.coin && { backgroundColor: UI.gold }]}>
          <Text style={styles.badgeText}>{props.badge.coin ? `●${props.badge.text}` : props.badge.text}</Text>
        </View>
      )}
    </Pressable>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  title: { color: UI.text, fontSize: 22, fontWeight: '900' },
  hard: { color: UI.danger, fontSize: 12, fontWeight: '700', marginTop: 2 },
  replayTag: { color: UI.accent, fontSize: 12, fontWeight: '800', marginTop: 2 },
  headerSide: { minWidth: 80 },
  headerBtn: { color: UI.dim, fontSize: 19, fontWeight: '700' },
  coinText: { color: UI.gold, fontWeight: '800', fontSize: 19 },
  queue: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    paddingHorizontal: 2,
    paddingTop: 8,
    paddingBottom: 6,
    minHeight: 54,
  },
  stopSign: { fontSize: 26, marginRight: 4 },
  more: { color: UI.text, fontSize: 15, fontWeight: '900', marginLeft: 4, marginBottom: 4 },
  seatCount: { color: UI.text, fontWeight: '900', fontSize: 12, marginTop: 2, opacity: 0.9 },
  dock: { marginTop: 2, borderRadius: 18, borderWidth: 2, paddingBottom: 8, paddingHorizontal: 10, overflow: 'hidden' },
  slots: { flexDirection: 'row', gap: 6, justifyContent: 'center', paddingTop: 4 },
  slot: {
    height: 76,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLocked: { borderColor: '#C9D4E5', backgroundColor: '#EEF2F7', gap: 2 },
  slotLockText: { fontSize: 11, fontWeight: '900', color: UI.dim },
  slotP: { fontSize: 22, fontWeight: '900', opacity: 0.35 },
  info: { color: UI.text, textAlign: 'center', marginVertical: 4, minHeight: 18, fontSize: 14, fontWeight: '600' },
  prize: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 12,
    marginTop: 10,
    backgroundColor: UI.panel,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: UI.gold,
  },
  prizeText: { color: UI.gold, fontSize: 15, fontWeight: '900' },
  prizeLock: { position: 'absolute', right: -6, bottom: -4, width: 34, height: 34 },
  prizeBar: { height: 20, borderRadius: 10, backgroundColor: UI.bg, overflow: 'hidden', justifyContent: 'center' },
  prizeFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 10, backgroundColor: UI.gold },
  prizePct: { color: UI.text, fontSize: 12, fontWeight: '900', textAlign: 'center' },
  mapChips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8 },
  mapChip: { color: UI.text, fontWeight: '900', fontSize: 16, backgroundColor: UI.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  vipBadge: { position: 'absolute', top: -10, right: -18, backgroundColor: UI.gold, borderRadius: 8, paddingHorizontal: 4, paddingVertical: 1 },
  vipBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  barrierCount: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  barrierCountText: { color: '#1A1D26', fontWeight: '900', fontSize: 13 },
  tutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: UI.panel,
    borderColor: UI.accent,
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 8,
    minHeight: 44,
  },
  tutText: { flex: 1, color: UI.text, fontSize: 16, fontWeight: '700' },
  tutBtn: { backgroundColor: UI.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  tutBtnText: { color: '#FFFFFF', fontWeight: '800' },
  introTag: { color: UI.gold, fontWeight: '900', fontSize: 12, letterSpacing: 2 },
  hl: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: 3, borderColor: UI.accent },
  cbSymbol: { color: '#FFFFFF', fontWeight: '900', fontSize: 14, textShadowColor: '#000', textShadowRadius: 3 },
  centerAbs: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  glow: { shadowColor: UI.accent, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 12 },
  tool: {
    backgroundColor: UI.panel,
    borderRadius: 14,
    width: 64,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  toolIcon: { color: UI.text, fontSize: 22 },
  toolText: { color: UI.text, fontWeight: '700', fontSize: 12, marginTop: 2 },
  badge: {
    position: 'absolute',
    top: -7,
    right: -7,
    backgroundColor: UI.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(31,42,68,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { width: '86%', backgroundColor: UI.panel, borderRadius: 22, padding: 20, alignItems: 'center', gap: 4, shadowColor: UI.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  overTitle: { color: UI.text, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  overSub: { color: UI.dim, textAlign: 'center' },
  newCar: { alignItems: 'center', backgroundColor: UI.bg2, borderRadius: 16, padding: 12, marginTop: 10, alignSelf: 'stretch' },
  newCarTitle: { color: UI.gold, fontWeight: '900', fontSize: 16 },
  newCarName: { color: UI.text, fontWeight: '900', fontSize: 20, marginTop: -4 },
  inShowcase: { color: UI.accent, fontWeight: '900', fontSize: 15, marginTop: 6 },
  showcaseBtn: { marginTop: 8, backgroundColor: UI.gold, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 9, borderBottomWidth: 4, borderBottomColor: '#C78F00' },
  showcaseBtnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  reward: { color: UI.gold, fontSize: 18, fontWeight: '700', marginVertical: 8 },
  stars: { color: UI.gold, fontSize: 40, letterSpacing: 4 },
});


/** Kazanma ekranında favori araba soldan girip yerine park eder */
function FinishCar({ model, width }: { model: CarModel; width: number }) {
  const x = useRef(new Animated.Value(-width)).current;
  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [x]);
  return (
    <Animated.View style={{ transform: [{ translateX: x }], alignSelf: 'center' }}>
      <CarArt model={model} width={110} />
    </Animated.View>
  );
}
