import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { ICONS, IconName } from './icons';
import { Text } from './Text';
import { UI } from '../game/palette';
import { Key, t } from '../i18n';

/** daily: alt çubukta yok, ana sayfadan açılır */
export type Tab = 'home' | 'map' | 'daily' | 'market' | 'garage' | 'settings';

const TABS: { key: Tab; icon: IconName; label: Key }[] = [
  { key: 'home', icon: 'tab-home', label: 'tab.home' },
  { key: 'map', icon: 'tab-map', label: 'tab.map' },
  { key: 'market', icon: 'tab-market', label: 'tab.market' },
  { key: 'garage', icon: 'tab-garage', label: 'tab.garage' },
  { key: 'settings', icon: 'tab-settings', label: 'tab.settings' },
];

/** Seçilen sekmenin ikonu zıplar */
function TabIcon({ name, on }: { name: IconName; on: boolean }) {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: on ? 1 : 0, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [on, a]);
  return (
    <Animated.View
      style={{
        transform: [
          { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
          { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] }) },
        ],
      }}
    >
      <Image source={ICONS[name]} style={{ width: 22, height: 22, opacity: on ? 1 : 0.65 }} />
    </Animated.View>
  );
}

/** Alt sekme çubuğu. dots: sekmede bekleyen bir şey varsa (ör. bugünün Günlük Otopark'ı) */
export default function TabBar({ tab, onTab, dots }: { tab: Tab; onTab(t: Tab): void; dots: Partial<Record<Tab, boolean>> }) {
  return (
    <View style={styles.bar}>
      {TABS.map((item) => {
        const on = item.key === tab;
        return (
          <Pressable key={item.key} onPress={() => onTab(item.key)} style={styles.item} hitSlop={4}>
            <View style={[styles.iconWrap, on && styles.iconOn]}>
              <TabIcon name={item.icon} on={on} />
              {dots[item.key] && <View style={styles.dot} />}
            </View>
            <Text style={[styles.label, on && styles.labelOn]}>{t(item.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: 70,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: 'rgba(31,42,68,0.08)',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 8,
    paddingHorizontal: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: { width: 44, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: '#DCEBFF' },
  label: { color: '#8592AD', fontSize: 11, fontWeight: '800' },
  labelOn: { color: UI.accent, fontWeight: '900' },
  // Bildirim ışığı: kırmızı, kenarlıklı, ikonun köşesinde
  dot: {
    position: 'absolute',
    top: -2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: UI.danger,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
