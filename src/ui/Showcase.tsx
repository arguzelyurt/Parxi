// Canlı parçalar: hareketli Parxi logosu ve arabaların sergilendiği açık vitrin sahnesi.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { CarModel } from '../core/garage';
import CarArt from './CarArt';
import { useReduceMotion } from './anim';

const LOGO_COLORS = ['#FF5A5F', '#FFB020', '#22C27A', '#3A86FF', '#8B5CF6'];

/** "Parxi": her harf kendi renginde, 6 pt zıplar; harfler arası 0.15s gecikme, 1.6s döngü */
export function AnimatedLogo({ size = 44 }: { size?: number }) {
  const letters = 'Parxi'.split('');
  const reduceMotion = useReduceMotion();
  const anims = useRef(letters.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (reduceMotion) {
      anims.forEach((a) => a.setValue(0));
      return;
    }
    const loops = anims.map((a, i) => {
      const seq = Animated.sequence([
        Animated.delay(i * 150),
        Animated.loop(
          Animated.sequence([
            Animated.timing(a, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(a, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
        ),
      ]);
      seq.start();
      return seq;
    });
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [anims, reduceMotion]);

  return (
    <View style={styles.logoRow}>
      {letters.map((ch, i) => {
        const translateY = anims[i].interpolate({
          inputRange: [0, 1],
          outputRange: [0, -6],
        });
        return (
          <Animated.View key={i} style={{ transform: [{ translateY }] }}>
            <Text
              style={[
                styles.letter,
                { fontSize: size, color: LOGO_COLORS[i % LOGO_COLORS.length] },
              ]}
            >
              {ch}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

/**
 * Açık vitrin: yumuşak gölge üzerinde 6 pt süzülen araba.
 */
export function Showcase({ model, width, silhouette }: { model: CarModel; width: number; silhouette?: boolean; glow?: string }) {
  const reduceMotion = useReduceMotion();
  const f = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      f.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(f, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(f, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [f, reduceMotion]);

  const carH = width / 2;
  const float = f.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const shadowScale = f.interpolate({ inputRange: [0, 1], outputRange: [1, 0.92] });
  const H = carH * 1.25;

  return (
    <View style={{ width, height: H, alignItems: 'center', justifyContent: 'flex-end', position: 'relative' }}>
      {/* Yumuşak zemin gölgesi */}
      <Animated.View
        style={[
          styles.podShadow,
          {
            width: width * 0.78,
            height: 20,
            bottom: 4,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />
      {/* Süzülen araba */}
      <Animated.View style={{ transform: [{ translateY: float }], position: 'relative', bottom: 10 }}>
        <CarArt model={model} width={width * 0.88} silhouette={silhouette} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  letter: { fontWeight: '900', letterSpacing: 0.5 },
  podShadow: { position: 'absolute', borderRadius: 50, backgroundColor: 'rgba(31,42,68,0.12)' },
});
