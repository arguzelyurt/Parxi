// Parxi - Tema Süs Katmanı (Decor.tsx)
// Her temanın kendine özgü hareketli süslemeleri (bulutlar, dalgalar, kar, neon, yapraklar, lunapark).
// Oyun alanının kenarında kalır, dokunmayı engellemez (pointerEvents="none").
// ASMR "calm" (sakin) modunda veya "hareketi azalt" ayarında animasyonlar durur.

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../Text';
import type { DecorKind } from '../../game/skins';

interface Props {
  decor: DecorKind;
  mini?: boolean;
  calm?: boolean;
  style?: ViewStyle;
}

export default function Decor({ decor, mini = false, calm = false, style }: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (calm) {
      anim.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration: 4000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [calm]);

  return (
    <View pointerEvents="none" style={[styles.root, mini && styles.miniRoot, style]}>
      {decor === 'clouds' && <CloudsDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'petals' && <PetalsDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'waves' && <WavesDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'snow' && <SnowDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'neon' && <NeonDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'leaves' && <LeavesDecor anim={anim} mini={mini} calm={calm} />}
      {decor === 'funfair' && <FunfairDecor anim={anim} mini={mini} calm={calm} />}
    </View>
  );
}

// -------------------------------------------------------------
// 1. Gökyüzü: Bulutlar ve sallanan ağaç
// -------------------------------------------------------------
function CloudsDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const cloudX1 = anim.interpolate({ inputRange: [0, 1], outputRange: [-40, mini ? 160 : 380] });
  const cloudX2 = anim.interpolate({ inputRange: [0, 1], outputRange: [mini ? 160 : 380, -40] });
  const treeRot = calm ? '0deg' : anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-3deg', '3deg', '-3deg'] });

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.cloud, { top: mini ? 8 : 18, transform: [{ translateX: cloudX1 }] }]}>
        <View style={[styles.cloudCircle, { width: mini ? 24 : 36, height: mini ? 24 : 36, borderRadius: 18 }]} />
        <View style={[styles.cloudCircle, { width: mini ? 18 : 28, height: mini ? 18 : 28, borderRadius: 14, left: mini ? 12 : 20, top: mini ? 4 : 6 }]} />
      </Animated.View>

      <Animated.View style={[styles.cloud, { top: mini ? 28 : 56, transform: [{ translateX: cloudX2 }], opacity: 0.8 }]}>
        <View style={[styles.cloudCircle, { width: mini ? 20 : 30, height: mini ? 20 : 30, borderRadius: 15 }]} />
        <View style={[styles.cloudCircle, { width: mini ? 16 : 24, height: mini ? 16 : 24, borderRadius: 12, left: mini ? 10 : 16, top: mini ? 3 : 5 }]} />
      </Animated.View>

      <Animated.View style={[styles.treeContainer, mini ? { right: 8, bottom: 4 } : { right: 16, bottom: 20 }, { transform: [{ rotate: treeRot }] }]}>
        <View style={[styles.treeFoliage, { width: mini ? 24 : 40, height: mini ? 32 : 54, backgroundColor: '#38A169', borderRadius: mini ? 12 : 20 }]} />
        <View style={[styles.treeTrunk, { width: mini ? 4 : 7, height: mini ? 10 : 16, backgroundColor: '#8B5A2B' }]} />
      </Animated.View>
    </View>
  );
}

// -------------------------------------------------------------
// 2. Bahar: Kelebek ve sallanan çiçekler
// -------------------------------------------------------------
function PetalsDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const butterflyX = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [mini ? 20 : 40, mini ? 120 : 300, mini ? 20 : 40] });
  const butterflyY = anim.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [mini ? 20 : 30, mini ? 12 : 18, mini ? 24 : 36, mini ? 16 : 24, mini ? 20 : 30] });

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Kelebek */}
      <Animated.View style={{ position: 'absolute', transform: [{ translateX: butterflyX }, { translateY: butterflyY }] }}>
        <View style={{ flexDirection: 'row', gap: 1 }}>
          <View style={{ width: mini ? 7 : 10, height: mini ? 7 : 10, borderRadius: 5, backgroundColor: '#3A86FF' }} />
          <View style={{ width: mini ? 7 : 10, height: mini ? 7 : 10, borderRadius: 5, backgroundColor: '#3A86FF' }} />
        </View>
      </Animated.View>

      {/* Zemin çim ve çiçekler */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: mini ? 20 : 36, backgroundColor: '#CDEFC0' }} />
      <View style={{ position: 'absolute', bottom: mini ? 8 : 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around' }}>
        {['#FF4D9A', '#FFB020', '#FF4D4D', '#B04CFF', '#FF4D9A'].map((col, idx) => (
          <View key={idx} style={{ width: mini ? 10 : 16, height: mini ? 10 : 16, borderRadius: 8, backgroundColor: col }} />
        ))}
      </View>
    </View>
  );
}

// -------------------------------------------------------------
// 3. Sahil: Güneş, dalgalar ve kumsal
// -------------------------------------------------------------
function WavesDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const waveShift = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-8, 8, -8] });
  const gullFly = anim.interpolate({ inputRange: [0, 1], outputRange: [mini ? -20 : -40, mini ? 180 : 420] });

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Güneş */}
      <View style={{ position: 'absolute', top: mini ? 10 : 18, right: mini ? 16 : 28, width: mini ? 28 : 46, height: mini ? 28 : 46, borderRadius: 23, backgroundColor: '#FFD13B' }} />

      {/* Martı */}
      <Animated.View style={{ position: 'absolute', top: mini ? 14 : 26, transform: [{ translateX: gullFly }] }}>
        <Text style={{ fontSize: mini ? 10 : 16, color: '#FFFFFF' }}>〜</Text>
      </Animated.View>

      {/* Deniz ve dalga katmanları */}
      <View style={{ position: 'absolute', bottom: mini ? 22 : 38, left: 0, right: 0, height: mini ? 18 : 28, backgroundColor: '#00B4D8' }} />
      <Animated.View style={{ position: 'absolute', bottom: mini ? 16 : 28, left: -20, right: -20, height: mini ? 12 : 20, backgroundColor: '#90E0EF', borderRadius: 10, transform: [{ translateX: waveShift }] }} />

      {/* Kumsal */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: mini ? 16 : 28, backgroundColor: '#FBE7B5' }} />
    </View>
  );
}

// -------------------------------------------------------------
// 4. Karlı Kasaba: Kar taneleri ve çatılı kulübe
// -------------------------------------------------------------
function SnowDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const snowY1 = anim.interpolate({ inputRange: [0, 1], outputRange: [-10, mini ? 90 : 200] });
  const snowY2 = anim.interpolate({ inputRange: [0, 1], outputRange: [-20, mini ? 90 : 200] });

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Kar taneleri */}
      {[20, 60, 100, 140, mini ? 80 : 220, mini ? 120 : 300].map((x, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: x,
            width: mini ? 3.5 : 6,
            height: mini ? 3.5 : 6,
            borderRadius: 3,
            backgroundColor: '#FFFFFF',
            transform: [{ translateY: i % 2 === 0 ? snowY1 : snowY2 }],
          }}
        />
      ))}

      {/* Kırmızı sevimli kulübe */}
      <View style={{ position: 'absolute', left: mini ? 16 : 30, bottom: mini ? 14 : 24, width: mini ? 36 : 56, height: mini ? 28 : 42, backgroundColor: '#E53935', borderWidth: 1.5, borderColor: '#1A1D26' }}>
        {/* Karlı beyaz çatı */}
        <View
          style={{
            position: 'absolute',
            top: mini ? -12 : -18,
            left: mini ? -4 : -6,
            width: 0,
            height: 0,
            borderLeftWidth: mini ? 22 : 34,
            borderRightWidth: mini ? 22 : 34,
            borderBottomWidth: mini ? 13 : 20,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderBottomColor: '#FFFFFF',
          }}
        />
        {/* Pencereler */}
        <View style={{ position: 'absolute', top: mini ? 8 : 12, left: mini ? 6 : 10, width: mini ? 6 : 9, height: mini ? 6 : 9, borderRadius: 1.5, backgroundColor: '#FFFFFF' }} />
        <View style={{ position: 'absolute', top: mini ? 8 : 12, right: mini ? 6 : 10, width: mini ? 6 : 9, height: mini ? 6 : 9, borderRadius: 1.5, backgroundColor: '#FFFFFF' }} />
      </View>
    </View>
  );
}

// -------------------------------------------------------------
// 5. Gece Neon: Koyu zemin, "PARK" tabelası ve akan neonlar
// -------------------------------------------------------------
function NeonDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const neonX1 = anim.interpolate({ inputRange: [0, 1], outputRange: [-30, mini ? 160 : 360] });
  const neonX2 = anim.interpolate({ inputRange: [0, 1], outputRange: [mini ? 160 : 360, -30] });

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#2B2350' }]}>
      {/* PARK Neon Başlığı */}
      <View style={{ position: 'absolute', top: mini ? 10 : 16, left: mini ? 14 : 24 }}>
        <Text style={{ fontSize: mini ? 14 : 22, fontWeight: '900', color: '#FFD13B', letterSpacing: 1.5 }}>PARK</Text>
      </View>

      {/* Kayan neon ışık çizgileri */}
      <Animated.View
        style={{
          position: 'absolute',
          top: mini ? 32 : 54,
          width: mini ? 24 : 46,
          height: mini ? 5 : 9,
          borderRadius: 2,
          backgroundColor: '#FF3366',
          transform: [{ translateX: neonX1 }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          top: mini ? 48 : 82,
          width: mini ? 20 : 38,
          height: mini ? 5 : 9,
          borderRadius: 2,
          backgroundColor: '#3DF5FF',
          transform: [{ translateX: neonX2 }],
        }}
      />
    </View>
  );
}

// -------------------------------------------------------------
// 6. Orman: Ağaçlar ve düşen yapraklar
// -------------------------------------------------------------
function LeavesDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const leafY1 = anim.interpolate({ inputRange: [0, 1], outputRange: [-10, mini ? 90 : 200] });
  const leafY2 = anim.interpolate({ inputRange: [0, 1], outputRange: [-20, mini ? 90 : 200] });
  const leafRot = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Çam Ağaçları */}
      <View style={{ position: 'absolute', bottom: 0, left: mini ? 10 : 20, flexDirection: 'row', alignItems: 'flex-end', gap: mini ? 4 : 8 }}>
        {[mini ? 34 : 56, mini ? 44 : 72, mini ? 30 : 50].map((h, i) => (
          <View
            key={i}
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: h * 0.32,
              borderRightWidth: h * 0.32,
              borderBottomWidth: h,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: i === 1 ? '#2E7D32' : '#388E3C',
            }}
          />
        ))}
      </View>

      {/* Düşen Yapraklar */}
      <Animated.View
        style={{
          position: 'absolute',
          left: mini ? 30 : 60,
          width: mini ? 6 : 10,
          height: mini ? 9 : 15,
          borderRadius: 5,
          backgroundColor: '#FFB020',
          transform: [{ translateY: leafY1 }, { rotate: leafRot }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: mini ? 80 : 160,
          width: mini ? 6 : 10,
          height: mini ? 8 : 14,
          borderRadius: 5,
          backgroundColor: '#FF4D4D',
          transform: [{ translateY: leafY2 }, { rotate: leafRot }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: mini ? 120 : 250,
          width: mini ? 6 : 10,
          height: mini ? 9 : 15,
          borderRadius: 5,
          backgroundColor: '#FF8A00',
          transform: [{ translateY: leafY1 }, { rotate: leafRot }],
        }}
      />
    </View>
  );
}

// -------------------------------------------------------------
// 7. Lunapark: Dönen dönme dolap ve zemin ampulleri
// -------------------------------------------------------------
function FunfairDecor({ anim, mini, calm }: { anim: Animated.Value; mini: boolean; calm: boolean }) {
  const wheelRot = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const r = mini ? 26 : 46;
  const s = r * 2;

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Dönme Dolap */}
      <View style={{ position: 'absolute', top: mini ? 4 : 10, left: mini ? 36 : 90 }}>
        <Animated.View
          style={{
            width: s,
            height: s,
            borderRadius: r,
            borderWidth: mini ? 2.5 : 4,
            borderColor: '#9B51E0',
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: wheelRot }],
          }}
        >
          {/* Kabinler / Gondollar */}
          {['#FF4D4D', '#3A86FF', '#2EC4B6', '#FFB020', '#FF3366', '#3DF5FF'].map((color, i) => {
            const rad = (i * 60 * Math.PI) / 180;
            const x = Math.cos(rad) * (r - 2);
            const y = Math.sin(rad) * (r - 2);
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  transform: [{ translateX: x }, { translateY: y }],
                  width: mini ? 7 : 12,
                  height: mini ? 7 : 12,
                  borderRadius: mini ? 2 : 3,
                  backgroundColor: color,
                }}
              />
            );
          })}
        </Animated.View>
      </View>

      {/* Alt zemin ampulleri */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: mini ? 14 : 24, backgroundColor: '#9B51E0', opacity: 0.8 }} />
      <View style={{ position: 'absolute', bottom: mini ? 5 : 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around' }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ width: mini ? 5 : 8, height: mini ? 5 : 8, borderRadius: 4, backgroundColor: '#FFD13B' }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  miniRoot: {
    borderRadius: 12,
  },
  cloud: {
    position: 'absolute',
    flexDirection: 'row',
  },
  cloudCircle: {
    backgroundColor: '#FFFFFF',
    opacity: 0.85,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  treeContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  treeFoliage: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  treeTrunk: {
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
});
