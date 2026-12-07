// Parxi - ASMR Oyun Efektleri (Effects.tsx)
// Dokunma halkası, toz bulutu, kavisli yolcu zıplaması, nota etiketleri,
// "Doldu!" rozeti, konfeti yağmuru, kombo rozeti ve dekoratif ağaçlar.

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { t } from '../../i18n';
import { COLORS, UI } from '../../game/palette';
import { PersonView } from '../GameScreen';
import { useReduceMotion } from '../anim';

export const EASE_SMOOTH = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

export const LERP = (a: number, b: number, k: number) => a + (b - a) * k;

// 1. Dokunma Halkası (0-420 ms)
export function TapRing({ x, y, color = '#FF4FA3', now, start }: { x: number; y: number; color?: string; now: number; start: number }) {
  const elapsed = Math.max(0, Math.min(420, now - start));
  const k = elapsed / 420;
  const size = 40 + k * 60;
  const opacity = 1 - k;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 3,
        borderColor: color,
        opacity,
      }}
    />
  );
}

// 2. Toz Bulutu (her biri 600 ms)
export function DustPuff({ x, y, now, start }: { x: number; y: number; now: number; start: number }) {
  const elapsed = Math.max(0, Math.min(600, now - start));
  const k = elapsed / 600;
  const size = 14 + k * 18;
  const opacity = 0.8 * (1 - k);

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#FFFFFF',
        opacity,
      }}
    />
  );
}

// 3. Kavisli Uçan Yolcu: hızlı sıçrama (380 ms) + varışta parıltı ve "+1" (toplam 620 ms)
const FLY_MS = 380;
export function FlyingPassenger({
  fromX,
  fromY,
  toX,
  toY,
  color,
  size,
  now,
  start,
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: number;
  size: number;
  now: number;
  start: number;
}) {
  const reduce = useReduceMotion();
  const el = Math.max(0, now - start);
  const k = Math.min(1, el / FLY_MS);
  const x = LERP(fromX, toX, EASE_SMOOTH(k));
  const arc = Math.sin(k * Math.PI) * 60;
  const y = LERP(fromY, toY, k * k * 0.4 + k * 0.6) - arc;
  // havada hafif uzar, sona doğru küçülerek araca girer
  const stretch = 1 + Math.sin(k * Math.PI) * 0.18;
  const scale = k < 0.6 ? LERP(1.15, 1.0, k / 0.6) : LERP(1.0, 0.25, EASE_SMOOTH((k - 0.6) / 0.4));
  const rotate = `${(toX >= fromX ? 1 : -1) * k * 18}deg`;
  const post = Math.max(0, (el - FLY_MS) / (620 - FLY_MS)); // varış sonrası 0..1

  return (
    <>
      {k < 1 && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: x, top: y, transform: [{ scale }, { scaleY: stretch }, { rotate }], zIndex: 100 }}
        >
          <PersonView color={color} size={size} front />
        </View>
      )}
      {post > 0 && post < 1 && !reduce && (
        <View pointerEvents="none" style={{ position: 'absolute', left: toX, top: toY, zIndex: 101 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            const r = 6 + post * 20;
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: 14 + Math.cos(ang) * r,
                  top: 14 + Math.sin(ang) * r,
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: COLORS[color],
                  borderWidth: 1,
                  borderColor: '#FFFFFF',
                  opacity: 1 - post,
                }}
              />
            );
          })}
          <Text style={{ position: 'absolute', left: 8, top: -10 - post * 18, fontWeight: '900', fontSize: 14, color: '#FFFFFF', opacity: 1 - post, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 2 }}>
            +1
          </Text>
        </View>
      )}
    </>
  );
}

// 4. Nota Etiketi ("Do ♪", "Re ♪" vb., 700 ms)
export function NoteLabel({ text, x, y, now, start }: { text: string; x: number; y: number; now: number; start: number }) {
  const elapsed = Math.max(0, Math.min(700, now - start));
  const k = elapsed / 700;
  const top = y - elapsed * 0.06;
  const opacity = 1 - k;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top,
        opacity,
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#FF4FA3',
        borderRadius: 10,
        paddingHorizontal: 7,
        paddingVertical: 2,
        zIndex: 105,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '900', color: '#D6337F' }}>{text}</Text>
    </View>
  );
}

// 5. "Doldu!" Rozeti (1300 ms)
export function FullBadge({ x, y, now, start }: { x: number; y: number; now: number; start: number }) {
  const elapsed = Math.max(0, Math.min(1300, now - start));
  const scale = elapsed < 150 ? 0.6 + (elapsed / 150) * 0.5 : 1 + Math.sin(elapsed / 90) * 0.04;
  const opacity = elapsed > 1000 ? 1 - (elapsed - 1000) / 300 : 1;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: [{ scale }],
        opacity,
        backgroundColor: '#FFC21A',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 3,
        shadowColor: '#D9A000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
        zIndex: 110,
      }}
    >
      <Text style={{ color: '#1F2A44', fontWeight: '900', fontSize: 14 }}>{t('game.fullBadge')}</Text>
    </View>
  );
}

// 6. Konfeti Yağmuru (1100 ms)
export function ConfettiShower({
  x,
  y,
  now,
  start,
  count = 18,
}: {
  x: number;
  y: number;
  now: number;
  start: number;
  count?: number;
}) {
  const elapsed = Math.max(0, Math.min(1100, now - start));
  if (count <= 0 || elapsed >= 1100) return null;

  const opacity = 1 - elapsed / 1100;
  const particles = [];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const v = 0.12 + (i % 3) * 0.04;
    const px = x + Math.cos(angle) * v * elapsed;
    const py = y + Math.sin(angle) * v * elapsed + 0.00025 * elapsed * elapsed;
    const rot = `${(elapsed / 3 + i * 40) % 360}deg`;
    const color = COLORS[i % COLORS.length];

    particles.push(
      <View
        key={i}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: px,
          top: py,
          width: 7,
          height: 11,
          borderRadius: 2,
          backgroundColor: color,
          transform: [{ rotate: rot }],
          opacity,
          zIndex: 115,
        }}
      />
    );
  }

  return <>{particles}</>;
}

// 7. Kombo Rozeti ("Süper! xN", 1900 ms)
export function ComboBadge({ count, now, start }: { count: number; now: number; start: number }) {
  const elapsed = Math.max(0, Math.min(1900, now - start));
  if (elapsed >= 1900) return null;

  const scale = elapsed < 150 ? 0.5 + (elapsed / 150) * 0.6 : 1 + Math.sin(elapsed / 110) * 0.05;
  const opacity = elapsed > 1600 ? 1 - (elapsed - 1600) / 300 : 1;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: 14,
        top: 96,
        transform: [{ rotate: '8deg' }, { scale }],
        opacity,
        zIndex: 120,
      }}
    >
      <View
        style={{
          backgroundColor: '#8B3BE0',
          borderRadius: 14,
          paddingHorizontal: 12,
          paddingVertical: 4,
          shadowColor: '#6A27B3',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 1,
          shadowRadius: 0,
          elevation: 5,
        }}
      >
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 17 }}>{t('game.combo', { n: count })}</Text>
      </View>
    </View>
  );
}

// 8. Arka Plan Süsleri (6 Ağaç + Bulut)
export function Scenery({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const swayAnim = useRef(new Animated.Value(0)).current;
  const cloudAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;

    const sway = Animated.loop(
      Animated.sequence([
        Animated.timing(swayAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swayAnim, { toValue: -1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    sway.start();

    const cloud = Animated.loop(
      Animated.timing(cloudAnim, { toValue: 1, duration: 28000, easing: Easing.linear, useNativeDriver: true })
    );
    cloud.start();

    return () => {
      sway.stop();
      cloud.stop();
    };
  }, [reducedMotion, swayAnim, cloudAnim]);

  const treeRotate = (delayFactor: number) => {
    if (reducedMotion) return '0deg';
    return swayAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [`${-6 * delayFactor}deg`, '0deg', `${6 * delayFactor}deg`],
    });
  };

  const cloudX = cloudAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-160, 460],
  });

  const treeStyle = (left: number, top: number, factor: number) => ({
    position: 'absolute' as const,
    left,
    top,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#2FAE5E',
    borderWidth: 2,
    borderColor: '#1E8A47',
    transform: [{ rotate: treeRotate(factor) }],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Çimen zemin */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 300, bottom: 0, backgroundColor: UI.grass }} />

      {/* Kayar bulut */}
      {!reducedMotion && (
        <Animated.View
          style={{
            position: 'absolute',
            top: 22,
            left: 0,
            width: 110,
            height: 34,
            borderRadius: 30,
            backgroundColor: '#FFFFFF',
            opacity: 0.8,
            transform: [{ translateX: cloudX }],
          }}
        />
      )}

      {/* 6 Kenar Ağacı */}
      <Animated.View style={treeStyle(-6, 330, 1.0)} />
      <Animated.View style={treeStyle(-8, 520, 0.7)} />
      <Animated.View style={treeStyle(-4, 680, 0.85)} />
      <Animated.View style={treeStyle(372, 360, 0.9)} />
      <Animated.View style={treeStyle(374, 560, 0.75)} />
      <Animated.View style={treeStyle(370, 720, 1.0)} />
    </View>
  );
}
