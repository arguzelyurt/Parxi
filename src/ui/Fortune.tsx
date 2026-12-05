// Şans Çarkı (ana sayfadaki pencerede ve Market'te ortak): günde 1 bedava, sonra 1 bilet.
// Yalnız disk döner; ibre ve zemin gölgesi sabit kalır.
import React, { useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Reward, WHEEL } from '../core/chests';
import { feel } from '../game/feel';
import { UI } from '../game/palette';
import { Key, t } from '../i18n';
import { ICONS } from './icons';

export function Wheel(p: {
  free: boolean;
  tickets: number;
  size?: number;
  /** Pencerede: çark üstte, düğme altta */
  compact?: boolean;
  onSpin(): number | null;
  onNeed(): void;
  onReward(r: Reward): void;
}) {
  const rot = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);
  const turns = useRef(0);
  const size = p.size ?? 130;
  const go = () => {
    if (spinning) return;
    if (!p.free && p.tickets < 1) return p.onNeed();
    const i = p.onSpin();
    if (i === null) return;
    setSpinning(true);
    feel('tap');
    // Dilim i'nin ortası (saat 3'ten saat yönünde i*45+22.5) okun altına (270°) gelsin
    const land = (270 - (i * 45 + 22.5) + 360) % 360;
    turns.current += 5;
    Animated.timing(rot, { toValue: turns.current * 360 + land, duration: 3200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      setSpinning(false);
      feel('win');
      p.onReward(WHEEL[i].reward);
    });
  };
  const rotate = rot.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  return (
    <View style={[styles.card, p.compact && styles.compact]}>
      <View style={{ width: size, height: size + 14, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[styles.ground, { width: size * 0.76 }]} />
        <Animated.Image source={ICONS['wheel-disc']} style={{ width: size, height: size, transform: [{ rotate }] }} />
        <View style={styles.pointerWrap} pointerEvents="none">
          <View style={styles.pointer} />
          <View style={styles.pin} />
        </View>
      </View>
      <View style={{ flex: p.compact ? 0 : 1, gap: 6, alignSelf: 'stretch' }}>
        <Text style={[styles.title, p.compact && { textAlign: 'center' }]}>{t('wheel.title')}</Text>
        <View style={styles.legend}>
          {WHEEL.map((w) => (
            <View key={w.id} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: w.color }]} />
              <Text style={styles.legendText} numberOfLines={1}>
                {t(`wheel.${w.id}` as Key)} · %{w.weight}
              </Text>
            </View>
          ))}
        </View>
        <Pressable onPress={go} disabled={spinning} accessibilityRole="button" style={({ pressed }) => [styles.btn, !p.free && { backgroundColor: '#2A4166' }, (pressed || spinning) && { opacity: 0.8 }]}>
          <Text style={styles.btnText}>{p.free ? t('wheel.free') : t('wheel.spin')}</Text>
          {!p.free && <Image source={ICONS.ticket} style={{ width: 18, height: 18 }} />}
          {!p.free && <Text style={styles.btnText}>1</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, backgroundColor: UI.panel, borderRadius: 20, padding: 12, alignItems: 'center' },
  compact: { flexDirection: 'column', alignSelf: 'stretch', backgroundColor: 'transparent', padding: 0 },
  ground: { position: 'absolute', bottom: 2, height: 12, borderRadius: 6, backgroundColor: '#000000', opacity: 0.12 },
  pointerWrap: { position: 'absolute', top: 0, alignItems: 'center', zIndex: 10, elevation: 4 },
  pointer: { width: 0, height: 0, borderLeftWidth: 11, borderRightWidth: 11, borderTopWidth: 22, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: UI.text },
  pin: { position: 'absolute', top: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: '#FFD700', borderWidth: 2, borderColor: '#FFFFFF' },
  title: { color: UI.text, fontSize: 18, fontWeight: '900' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  legendItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: UI.dim, fontSize: 11, fontWeight: '700', flexShrink: 1 },
  btn: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#3BCE7A', borderRadius: 12, paddingVertical: 11 },
  btnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
});
