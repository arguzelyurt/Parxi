// Parxi - Durak yolcusu (Rider.tsx)
// Onaylanan "Günlük hayat" tasarımı: kollu-bacaklı yolcu, aksesuar (sırt çantası, valiz,
// kulaklık, şemsiye) ve bekleme hareketleri (bakınma, ayak vurma, saate/telefona bakma,
// el sallama, gerinme). Gövde rengi hep oyundaki renktir; kafa kozmetik görünümden gelir.

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Text } from '../Text';
import { COLORS, SYMBOLS } from '../../game/palette';
import { HeadFront, handTone } from '../RiderHead';
import { useReduceMotion } from '../anim';

const OL = '#1A1D26';
export const SKINS = ['#FFD9B3', '#F1B98A', '#C98B5C', '#8D5A3B'];
type Idle = 'look' | 'tap' | 'watch' | 'phone' | 'wave' | 'stretch';
const IDLES: Idle[] = ['look', 'tap', 'watch', 'phone', 'look', 'wave', 'stretch'];
type Acc = 'pack' | 'case' | 'phones' | 'umb' | null;
// Renkli aksesuarlar (kulaklık, şemsiye) yolcu rengiyle karışıyordu: yalnız nötr aksesuarlar kaldı
const ACCS: Acc[] = ['pack', 'case', null, null, null];

export const skinOf = (seed: number) => SKINS[Math.abs(seed * 5 + 1) % SKINS.length];
export const accOf = (seed: number): Acc => ACCS[Math.abs(seed * 7 + 3) % ACCS.length];

/** Omuzdan sarkan kol: üst uç sabit, alt uç döner */
function Arm({ side, len, w, color, hand, rot }: { side: -1 | 1; len: number; w: number; color: string; hand: string; rot: Animated.AnimatedInterpolation<string> | string }) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: -len,
        [side < 0 ? 'left' : 'right']: -w * 0.55,
        width: w,
        height: len * 2,
        transform: [{ rotate: rot as string }],
      }}
    >
      <View style={{ marginTop: len, width: w, height: len, borderRadius: w / 2, backgroundColor: color }} />
      {/* el */}
      <View style={{ position: 'absolute', bottom: -w * 0.25, width: w, height: w, borderRadius: w, backgroundColor: hand }} />
    </Animated.View>
  );
}

export function Rider({
  color,
  size,
  front,
  vip,
  lively = 0,
  seed = 0,
  skin,
  colorBlind,
}: {
  color: number;
  size: number;
  front?: boolean;
  vip?: boolean;
  lively?: number;
  seed?: number;
  skin: string;
  colorBlind?: boolean;
}) {
  const still = useReduceMotion();
  const live = lively > 0 && !still;
  const idle = IDLES[Math.abs(seed * 3 + (seed >> 2)) % IDLES.length];
  const acc = accOf(seed);
  const skinTone = skin === 'klasik' ? skinOf(seed) : '#FFD7B0';
  const hand = handTone(skin, skinTone);
  const head = size * 0.41;
  const bw = size * 0.54;
  const bh = size * 0.34;
  const arm = size * 0.26;
  const aw = Math.max(3, size * 0.1);
  const leg = size * 0.14;

  const p = useRef(new Animated.Value(0)).current; // 0..1 hareket evresi
  const br = useRef(new Animated.Value(0)).current; // nefes

  useEffect(() => {
    if (!live) return;
    const dur = 1100 + (seed % 4) * 120;
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(br, { toValue: 1, duration: 900 + (seed % 5) * 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(br, { toValue: 0, duration: 900 + (seed % 5) * 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const t0 = setTimeout(() => breathe.start(), (seed % 7) * 120);
    const act = Animated.loop(
      Animated.sequence([
        Animated.delay(900 + ((seed * 631) % 2600) / lively),
        Animated.timing(p, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(p, { toValue: 0, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const t1 = setTimeout(() => act.start(), (seed % 6) * 380);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      breathe.stop();
      act.stop();
      p.setValue(0);
      br.setValue(0);
    };
  }, [live, lively, seed, p, br]);

  const poses = useMemo(() => {
    const ip = (out: (number | string)[], inp = [0, 0.15, 0.85, 1]) => p.interpolate({ inputRange: inp, outputRange: out as number[] });
    const osc = (a: number, b: number) => p.interpolate({ inputRange: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1], outputRange: [a, b, a, b, a, b, a, a] });
    const deg = (v: Animated.AnimatedInterpolation<number>) => v.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] });
    const zero = '0deg';
    let lArm: Animated.AnimatedInterpolation<string> | string = zero;
    let rArm: Animated.AnimatedInterpolation<string> | string = zero;
    let headRot: Animated.AnimatedInterpolation<string> | string = zero;
    let headX: Animated.AnimatedInterpolation<number> | number = 0;
    let legY: Animated.AnimatedInterpolation<number> | number = 0;
    let bodyY: Animated.AnimatedInterpolation<number> | number = 0;
    let phone: Animated.AnimatedInterpolation<number> | number = 0;
    if (live) {
      if (idle === 'look') {
        const d = seed % 2 ? 1 : -1;
        headRot = deg(ip([0, 9 * d, 9 * d, 0]));
        headX = ip([0, 2.2 * d, 2.2 * d, 0]);
      } else if (idle === 'tap') {
        legY = osc(0, -size * 0.07);
      } else if (idle === 'watch') {
        lArm = deg(ip([0, -105, -105, 0]));
        headRot = deg(ip([0, 6, 6, 0]));
      } else if (idle === 'phone') {
        lArm = deg(ip([0, -62, -62, 0]));
        rArm = deg(ip([0, 62, 62, 0]));
        headRot = deg(ip([0, 7, 7, 0]));
        phone = ip([0, 1, 1, 0]);
      } else if (idle === 'wave') {
        rArm = deg(osc(-150, -118));
      } else {
        lArm = deg(ip([0, 165, 165, 0]));
        rArm = deg(ip([0, -165, -165, 0]));
        bodyY = ip([0, -size * 0.04, -size * 0.04, 0]);
      }
    }
    return { lArm, rArm, headRot, headX, legY, bodyY, phone };
  }, [live, idle, seed, size, p]);

  const bodyColor = COLORS[color];
  const sY = br.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + 0.035 * Math.max(1, lively)] });
  const W = size * 0.7;

  return (
    <View style={{ width: W, height: size, alignItems: 'center' }}>
      {/* yere düşen yumuşak gölge */}
      <View style={{ position: 'absolute', bottom: size * 0.02, width: bw * 1.15, height: size * 0.09, borderRadius: size, backgroundColor: 'rgba(30,36,60,0.12)' }} />
      {vip && (
        <Text style={{ position: 'absolute', top: -size * 0.42, fontSize: size * 0.36, zIndex: 2 }} accessibilityLabel="VIP">
          👑
        </Text>
      )}
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: poses.bodyY as number }, { scaleY: sY }] }}>
        {/* kulaklık: kafanın arkasında yay */}
        <Animated.View style={{ transform: [{ translateX: poses.headX as number }, { rotate: poses.headRot as string }], alignItems: 'center', zIndex: 3 }}>
          <HeadFront skin={skin} s={head} front={front} seed={seed} tone={skinTone} color={COLORS[color]} />
          {acc === 'phones' && (
            <>
              <View style={{ position: 'absolute', top: -head * 0.12, width: head * 1.15, height: head * 0.7, borderTopLeftRadius: head, borderTopRightRadius: head, borderWidth: Math.max(2, head * 0.1), borderBottomWidth: 0, borderColor: '#2A2F45' }} />
              <View style={{ position: 'absolute', top: head * 0.28, left: -head * 0.1, width: head * 0.22, height: head * 0.34, borderRadius: head * 0.1, backgroundColor: '#FF5A5A', borderWidth: 1, borderColor: OL }} />
              <View style={{ position: 'absolute', top: head * 0.28, right: -head * 0.1, width: head * 0.22, height: head * 0.34, borderRadius: head * 0.1, backgroundColor: '#FF5A5A', borderWidth: 1, borderColor: OL }} />
            </>
          )}
        </Animated.View>
        <View style={{ marginTop: 1, width: bw, alignItems: 'center' }}>
          {/* sırt çantası: gövdenin arkasında */}
          {acc === 'pack' && <View style={{ position: 'absolute', top: bh * 0.05, width: bw * 1.3, height: bh * 0.85, borderRadius: bw * 0.25, backgroundColor: '#9B7650' }} />}
          {/* kollar */}
          <View style={{ position: 'absolute', top: bh * 0.12, left: 0, right: 0, height: 0 }}>
            <Arm side={-1} len={arm} w={aw} color={bodyColor} hand={hand} rot={poses.lArm} />
            {acc === 'case' || acc === 'umb' ? <Arm side={1} len={arm * 0.8} w={aw} color={bodyColor} hand={hand} rot={'8deg'} /> : <Arm side={1} len={arm} w={aw} color={bodyColor} hand={hand} rot={poses.rArm} />}
          </View>
          {/* gövde: renk oyun kuralı. Konturu yok, renk olduğu gibi görünsün */}
          <View
            style={{
              width: bw,
              height: bh,
              borderTopLeftRadius: bw * 0.46,
              borderTopRightRadius: bw * 0.46,
              borderBottomLeftRadius: bw * 0.16,
              borderBottomRightRadius: bw * 0.16,
              backgroundColor: bodyColor,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* omuz parlaması */}
            <View style={{ position: 'absolute', top: bh * 0.14, left: bw * 0.18, width: bw * 0.18, height: bh * 0.34, borderRadius: bw, backgroundColor: 'rgba(255,255,255,0.35)' }} />
            {/* fermuar ve yaka */}
            <View style={{ position: 'absolute', top: 0, width: bw * 0.28, height: bh * 0.18, borderBottomLeftRadius: bw, borderBottomRightRadius: bw, backgroundColor: 'rgba(0,0,0,0.16)' }} />
            {!colorBlind && <View style={{ position: 'absolute', top: bh * 0.18, bottom: 0, width: 1.2, backgroundColor: 'rgba(0,0,0,0.16)' }} />}
            {colorBlind && <Text style={{ fontSize: size * 0.24, fontWeight: '900', color: 'rgba(18,20,28,0.8)' }}>{SYMBOLS[color]}</Text>}
          </View>
          {/* telefon */}
          {idle === 'phone' && live && (
            <Animated.View style={{ position: 'absolute', top: bh * 0.2, width: bw * 0.3, height: bw * 0.45, borderRadius: 2, backgroundColor: '#8FD3FF', borderWidth: 1, borderColor: OL, opacity: poses.phone as number }} />
          )}
          {/* valiz / şemsiye: sağ elde */}
          {acc === 'case' && (
            <View style={{ position: 'absolute', right: -bw * 0.75, top: bh * 0.55, width: bw * 0.5, height: bw * 0.62, borderRadius: 3, backgroundColor: '#6B6B6B' }} />
          )}
          {acc === 'umb' && (
            <>
              <View style={{ position: 'absolute', right: -bw * 0.38, top: -bh * 0.25, width: 2.5, height: bh * 1.5, backgroundColor: OL, transform: [{ rotate: '8deg' }] }} />
              <View style={{ position: 'absolute', right: -bw * 0.72, top: -bh * 0.4, width: bw * 0.62, height: bh * 0.34, borderTopLeftRadius: bw, borderTopRightRadius: bw, backgroundColor: '#4F8CFF', borderWidth: 1, borderColor: OL }} />
            </>
          )}
        </View>
        {/* bacaklar ve yolcu renginde ayakkabılar */}
        <View style={{ flexDirection: 'row', gap: bw * 0.06 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: leg, height: leg, backgroundColor: '#3A405C' }} />
            <View style={{ width: leg * 1.35, height: leg * 0.55, borderTopLeftRadius: leg, borderTopRightRadius: leg, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: bodyColor }} />
          </View>
          <Animated.View style={{ alignItems: 'center', transform: [{ translateY: poses.legY as number }] }}>
            <View style={{ width: leg, height: leg, backgroundColor: '#3A405C' }} />
            <View style={{ width: leg * 1.35, height: leg * 0.55, borderTopLeftRadius: leg, borderTopRightRadius: leg, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: bodyColor }} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
