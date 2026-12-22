// Seviye sonu kutlamaları (market: Konfeti, Balon, Yıldız, Havai fişek).
// Her parçanın hareketi tek bir 0..1 sayacından türetilir (yerel sürücü).

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { COLORS } from '../game/palette';
import { useReduceMotion } from './anim';

const FX_COLORS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => COLORS[i]);
const DURATION: Record<string, number> = { konfeti: 3200, balon: 4600, yildiz: 3200, havai: 3400 };

function seeded(i: number, k: number) {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

type Anim = Animated.Value;
type Area = { a: Anim; width: number; height: number; small: boolean };

/** 0..1 sayacından, `from`..`to` aralığında 0→1 ilerleyen değer */
const span = (a: Anim, from: number, to: number) => a.interpolate({ inputRange: [0, from, to, 1], outputRange: [0, 0, 1, 1], extrapolate: 'clamp' });

/** Gerçek konfeti: kare, yuvarlak ve kıvrımlı şeritler; dönerek ve takla atarak süzülür. İki yandan da patlar. */
function Confetti({ a, width, height, small }: Area) {
  const n = small ? 34 : 80;
  return Array.from({ length: n }, (_, i) => {
    const burst = i < n * 0.4; // alt köşelerden fışkıranlar
    const left = i % 2 === 0;
    const color = FX_COLORS[i % 8];
    const delay = 0.001 + seeded(i, 2) * (burst ? 0.08 : 0.35);
    const x0 = burst ? (left ? 0 : width) : seeded(i, 1) * width;
    const x1 = burst ? x0 + (left ? 1 : -1) * (0.15 + seeded(i, 3) * 0.75) * width : x0 + (seeded(i, 3) - 0.5) * 90;
    const peak = height * (0.05 + seeded(i, 4) * 0.45);
    const y = burst
      ? a.interpolate({ inputRange: [0, delay, delay + 0.28, 1], outputRange: [height + 20, height + 20, peak, height + 40] })
      : a.interpolate({ inputRange: [0, delay, 1], outputRange: [-30, -30, height * (0.75 + seeded(i, 5) * 0.4)] });
    const x = a.interpolate({ inputRange: [0, delay, delay + 0.28, 1], outputRange: [x0, x0, x0 + (x1 - x0) * 0.75, x1] });
    const spin = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(seeded(i, 6) - 0.5) * 1440}deg`] });
    // takla: parça incelip kalınlaşır, kâğıt dönüyormuş gibi görünür
    const flip = a.interpolate({ inputRange: [0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1], outputRange: [1, 0.15, 1, 0.15, 1, 0.15, 1, 0.15, 1] });
    const fade = a.interpolate({ inputRange: [0, delay, delay + 0.001, 0.88, 1], outputRange: [0, 0, 1, 1, 0] });
    const shape = i % 3;
    return (
      <Animated.View key={i} style={{ position: 'absolute', left: 0, top: 0, opacity: fade, transform: [{ translateX: x }, { translateY: y }, { rotate: spin }, { scaleX: flip }] }}>
        {shape === 0 ? (
          <View style={{ width: 9, height: 14, borderRadius: 2, backgroundColor: color }} />
        ) : shape === 1 ? (
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
        ) : (
          <Svg width={14} height={30} viewBox="0 0 14 30">
            <Path d="M4 1 C14 7 0 13 8 19 C13 23 6 26 9 29" stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" />
          </Svg>
        )}
      </Animated.View>
    );
  });
}

/** Parlak lastik balon: damla gövde, ışık yansıması, altta düğüm ve kıvrılan ip */
export function BalloonShape({ color, w }: { color: string; w: number }) {
  return (
    <Svg width={w} height={w * 2.1} viewBox="0 0 100 210">
      <Path d="M50 122 C40 140 62 154 50 170 C40 184 56 194 50 208" stroke="#7F8DAA" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Path d="M50 4 C80 4 97 27 97 55 C97 86 70 112 50 116 C30 112 3 86 3 55 C3 27 20 4 50 4 Z" fill={color} />
      {/* alt yanda gölge: balon yuvarlak görünsün */}
      <Path d="M97 55 C97 86 70 112 50 116 C72 100 86 78 86 46 C86 34 82 22 74 13 C88 22 97 37 97 55 Z" fill="#000" opacity={0.14} />
      <Path d="M50 114 L40 127 Q50 123 60 127 Z" fill={color} />
      <Ellipse cx={30} cy={34} rx={10} ry={18} fill="#FFFFFF" opacity={0.55} transform="rotate(32 30 34)" />
      <Circle cx={21} cy={61} r={4.5} fill="#FFFFFF" opacity={0.5} />
    </Svg>
  );
}

function Balloons({ a, width, height, small }: Area) {
  const n = small ? 9 : 16;
  return Array.from({ length: n }, (_, i) => {
    const w = (small ? 24 : 46) * (0.8 + seeded(i, 1) * 0.45);
    const x = ((i + seeded(i, 2) * 0.8) / n) * (width - w);
    const delay = 0.001 + ((i * 7) % n) / n / 2.6;
    const y = a.interpolate({ inputRange: [0, delay, Math.min(0.999, delay + 0.6), 1], outputRange: [height + 10, height + 10, -w * 2.2, -w * 2.2] });
    const d = seeded(i, 3) > 0.5 ? 1 : -1;
    const sway = a.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, 14 * d, -10 * d, 14 * d, -10 * d, 0] });
    const tilt = a.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', `${7 * d}deg`, `${-5 * d}deg`, `${7 * d}deg`, `${-5 * d}deg`, '0deg'] });
    return (
      <Animated.View key={i} style={{ position: 'absolute', left: x, top: 0, transform: [{ translateY: y }, { translateX: sway }, { rotate: tilt }] }}>
        <BalloonShape color={FX_COLORS[(i * 3) % 8]} w={w} />
      </Animated.View>
    );
  });
}

const STAR = 'M50 4 L63 35 L96 38 L71 60 L79 93 L50 75 L21 93 L29 60 L4 38 L37 35 Z';

/** Altın yıldızlar: patlayarak belirir, döner ve parlayıp söner; aralarında minik pırıltılar */
function Stars({ a, width, height, small }: Area) {
  const n = small ? 14 : 30;
  return Array.from({ length: n }, (_, i) => {
    const sparkle = i % 3 === 2;
    const size = (sparkle ? 16 : 26 + seeded(i, 1) * 28) * (small ? 0.65 : 1);
    const t0 = 0.001 + seeded(i, 2) * 0.55;
    const scale = a.interpolate({ inputRange: [0, t0, t0 + 0.1, t0 + 0.18, t0 + 0.32, t0 + 0.42, 1], outputRange: [0, 0, 1.35, 0.9, 1.1, 0, 0] });
    const rise = span(a, t0, t0 + 0.42).interpolate({ inputRange: [0, 1], outputRange: [0, -36] });
    const rot = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(seeded(i, 3) - 0.5) * 360}deg`] });
    return (
      <Animated.View
        key={i}
        style={{ position: 'absolute', left: seeded(i, 4) * (width - size), top: seeded(i, 5) * (height - size), transform: [{ translateY: rise }, { scale }, { rotate: rot }] }}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {sparkle ? (
            <Path d="M50 0 C55 36 64 45 100 50 C64 55 55 64 50 100 C45 64 36 55 0 50 C36 45 45 36 50 0 Z" fill="#FFF3B0" stroke="#F2A900" strokeWidth={5} />
          ) : (
            <>
              <Path d={STAR} fill="#FFC928" stroke="#E08A00" strokeWidth={7} strokeLinejoin="round" />
              <Path d="M50 20 L57 40 L40 42 Z" fill="#FFF3B0" />
            </>
          )}
        </Svg>
      </Animated.View>
    );
  });
}

/** Havai fişek: koyulaşan gökyüzünde roket izi yükselir, patlayıp ışık çizgileri saçar */
function Fireworks({ a, width, height, small }: Area) {
  const shells = small ? 3 : 6;
  const rays = 18;
  const night = a.interpolate({ inputRange: [0, 0.08, 0.85, 1], outputRange: [0, 0.36, 0.36, 0] });
  return (
    <>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width, height, backgroundColor: '#0D1238', opacity: night }} />
      {Array.from({ length: shells }, (_, b) => {
        const cx = width * [0.28, 0.72, 0.5, 0.18, 0.8, 0.45][b];
        const cy = height * [0.28, 0.2, 0.44, 0.6, 0.55, 0.16][b];
        const R = (small ? 46 : 110) * (0.85 + seeded(b, 1) * 0.35);
        const t0 = 0.02 + b * (0.5 / shells);
        const boom = t0 + 0.14;
        const color = FX_COLORS[[2, 7, 4, 0, 3, 6][b]];
        const rocketY = a.interpolate({ inputRange: [0, t0, boom, 1], outputRange: [height, height, cy, cy] });
        const rocketOp = a.interpolate({ inputRange: [0, t0, t0 + 0.01, boom, boom + 0.01, 1], outputRange: [0, 0, 1, 1, 0, 0] });
        const grow = a.interpolate({ inputRange: [0, boom, boom + 0.08, boom + 0.34, 1], outputRange: [0.05, 0.05, 0.75, 1, 1] });
        const op = a.interpolate({ inputRange: [0, boom, boom + 0.01, boom + 0.2, boom + 0.36, 1], outputRange: [0, 0, 1, 1, 0, 0] });
        const drop = span(a, boom, boom + 0.36).interpolate({ inputRange: [0, 1], outputRange: [0, R * 0.25] });
        return (
          <React.Fragment key={b}>
            <Animated.View style={{ position: 'absolute', left: cx - 2, top: 0, opacity: rocketOp, transform: [{ translateY: rocketY }] }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#FFF7C2' }} />
              <View style={{ width: 2, marginLeft: 1, height: 26, backgroundColor: '#FFD36B', opacity: 0.6 }} />
            </Animated.View>
            <Animated.View style={{ position: 'absolute', left: cx - R, top: cy - R, opacity: op, transform: [{ translateY: drop }, { scale: grow }] }}>
              <Svg width={R * 2} height={R * 2} viewBox="-100 -100 200 200">
                <Circle cx={0} cy={0} r={34} fill={color} opacity={0.25} />
                {Array.from({ length: rays }, (_, j) => {
                  const ang = (j / rays) * Math.PI * 2;
                  const len = j % 2 ? 96 : 76;
                  const [c, s] = [Math.cos(ang), Math.sin(ang)];
                  return (
                    <React.Fragment key={j}>
                      <Line x1={c * 38} y1={s * 38} x2={c * (len - 8)} y2={s * (len - 8)} stroke={color} strokeWidth={4} strokeLinecap="round" />
                      <Circle cx={c * len} cy={s * len} r={5} fill="#FFFFFF" />
                    </React.Fragment>
                  );
                })}
                {Array.from({ length: 9 }, (_, j) => {
                  const ang = (j / 9) * Math.PI * 2 + 0.3;
                  return <Rect key={j} x={Math.cos(ang) * 24 - 3} y={Math.sin(ang) * 24 - 3} width={6} height={6} rx={3} fill="#FFF3B0" />;
                })}
              </Svg>
            </Animated.View>
          </React.Fragment>
        );
      })}
    </>
  );
}

const KINDS: Record<string, (p: Area) => React.ReactNode> = { konfeti: Confetti, balon: Balloons, yildiz: Stars, havai: Fireworks };

/** Seviye sonunda (ve market önizlemesinde) oynayan kutlama. `sade` ise hiçbir şey çizmez. */
export function WinFx({ kind, width, height }: { kind: string; width: number; height: number }) {
  const a = useRef(new Animated.Value(0)).current;
  const still = useReduceMotion();
  useEffect(() => {
    const ms = DURATION[kind];
    if (!ms || still) return;
    a.setValue(0);
    const anim = Animated.loop(Animated.timing(a, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }), { iterations: 2 });
    anim.start();
    return () => anim.stop();
  }, [a, kind, still]);
  const Kind = KINDS[kind];
  if (!Kind || still) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
      <Kind a={a} width={width} height={height} small={height < 250} />
    </View>
  );
}
