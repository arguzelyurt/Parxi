// Ödül animasyonu: paralar basılan yerden çıkıp üstteki kendi sayacına uçar, sayaç zıplar.
// Kullanım: const fly = useFlyCoins(); fly(fromRef, miktar, () => kaydet(), 'gems')
// Coin, elmas ve bilet ayrı hedeflere uçar; görünürde sayaç yoksa (ör. oyun ekranı) coin sayacına.
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ICONS } from './icons';

type Pt = { x: number; y: number };
/** Ölçülebilen görünümün örneği (RN 0.88: ReactNativeElement) */
export type ViewRef = React.ComponentRef<typeof View>;
export type FlyKind = 'coins' | 'gems' | 'tickets';
const IMG: Record<FlyKind, keyof typeof ICONS> = { coins: 'coin', gems: 'gem', tickets: 'ticket' };
interface Flight {
  id: number;
  from: Pt;
  to: Pt;
  count: number;
  kind: FlyKind;
  art?: FlyArt;
}

/** Sayacı olmayan ödüller (güçlendirici, eşya): bulunduğu yerden yukarı akar */
export type FlyArt = { glyph?: string; icon?: keyof typeof ICONS };

interface Ctx {
  /** `from` ölçülebilen bir görünüm (ref) ya da ekran noktası; bitince onDone */
  fly(from: ViewRef | Pt | null, amount: number, onDone?: () => void, kind?: FlyKind, art?: FlyArt): void;
  /** Sayaç kendini hedef olarak kaydeder (varsayılan: coin) */
  setTarget(v: ViewRef | null, kind?: FlyKind): void;
  /** Sayaç "zıplama" değeri (0→1→0) */
  bump: Animated.Value;
  bumps: Record<FlyKind, Animated.Value>;
}

const FlyCtx = createContext<Ctx | null>(null);

export const useFlyCoins = () => useContext(FlyCtx);

const measure = (v: ViewRef): Promise<Pt | null> =>
  new Promise((res) => {
    setTimeout(() => res(null), 250); // ekrandan kalkmış görünüm cevap vermeyebilir
    try {
      v.measureInWindow((x: number, y: number, w: number, h: number) => res(w || h ? { x: x + w / 2, y: y + h / 2 } : null));
    } catch {
      res(null);
    }
  });

export function FlyCoinsProvider({ children }: { children: React.ReactNode }) {
  const targets = useRef<Partial<Record<FlyKind, ViewRef | null>>>({});
  const bumps = useRef({ coins: new Animated.Value(0), gems: new Animated.Value(0), tickets: new Animated.Value(0) }).current;
  const bump = bumps.coins;
  const [flights, setFlights] = useState<Flight[]>([]);
  const nextId = useRef(1);

  const fly = useCallback<Ctx['fly']>(
    async (from, amount, onDone, kind = 'coins', art) => {
      const start = from && 'measureInWindow' in from ? await measure(from as ViewRef) : (from as Pt | null);
      const own = art ? null : targets.current[kind];
      let end = own ? await measure(own) : null;
      if (!end && !art && targets.current.coins) end = await measure(targets.current.coins);
      if (!end && start) end = { x: start.x, y: Math.max(60, start.y - 360) };
      if (!start || !end) {
        onDone?.();
        return;
      }
      const count = art ? Math.max(3, Math.min(7, amount + 2)) : kind === 'coins' ? Math.max(5, Math.min(12, Math.round(amount / 6))) : Math.max(3, Math.min(10, amount));
      const id = nextId.current++;
      const to = end;
      setFlights((f) => [...f, { id, from: start, to, count, kind, art }]);
      const b = bumps[kind];
      // Coinler varınca: kaydet, sayaç zıplasın
      setTimeout(() => {
        onDone?.();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        b.setValue(0);
        Animated.sequence([
          Animated.timing(b, { toValue: 1, duration: 140, useNativeDriver: true }),
          Animated.spring(b, { toValue: 0, friction: 4, useNativeDriver: true }),
        ]).start();
      }, 820);
      setTimeout(() => setFlights((f) => f.filter((x) => x.id !== id)), 1400);
    },
    [bumps],
  );

  const setTarget = useCallback((v: ViewRef | null, kind: FlyKind = 'coins') => {
    if (v) targets.current[kind] = v;
  }, []);

  return (
    <FlyCtx.Provider value={{ fly, setTarget, bump, bumps }}>
      {children}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        {flights.map((f) => (
          <Burst key={f.id} f={f} />
        ))}
      </View>
    </FlyCtx.Provider>
  );
}

function Burst({ f }: { f: Flight }) {
  const coins = useRef(
    Array.from({ length: f.count }, (_, i) => ({
      t: new Animated.Value(0),
      // önce etrafa saçılır, sonra kavisle sayaca gider
      dx: Math.cos((i / f.count) * Math.PI * 2) * (36 + (i % 3) * 14),
      dy: Math.sin((i / f.count) * Math.PI * 2) * (30 + (i % 2) * 16) - 20,
      delay: i * 35,
    })),
  ).current;
  React.useEffect(() => {
    Animated.parallel(
      coins.map((c) =>
        Animated.sequence([
          Animated.delay(c.delay),
          Animated.timing(c.t, { toValue: 1, duration: 720, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        ]),
      ),
    ).start();
  }, [coins]);
  const S = 26;
  return (
    <>
      {coins.map((c, i) => {
        const tx = c.t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [f.from.x, f.from.x + c.dx, f.to.x] });
        const ty = c.t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [f.from.y, f.from.y + c.dy, f.to.y] });
        const sc = c.t.interpolate({ inputRange: [0, 0.15, 0.3, 0.9, 1], outputRange: [0.2, 1.25, 1, 0.8, 0.4] });
        const op = c.t.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: -S / 2,
              top: -S / 2,
              opacity: op,
              transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
            }}
          >
            {f.art?.glyph ? (
              <Text style={{ fontSize: S - 4, color: '#2A6FD6' }}>{f.art.glyph}</Text>
            ) : (
              <Image source={ICONS[f.art?.icon ?? IMG[f.kind]]} style={{ width: S, height: S }} />
            )}
          </Animated.View>
        );
      })}
    </>
  );
}
