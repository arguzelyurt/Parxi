// Ortak parçalar: Glugo'daki düğme, kart ve başlık düzeni.
import React, { createContext, useContext, useRef } from 'react';
import { ActivityIndicator, Animated, Image, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { FlyKind, useFlyCoins, ViewRef } from './FlyCoins';
import { num } from '../i18n';
import { ICONS } from './icons';
import { Text } from './Text';
import { UI } from '../game/palette';

export function Btn(props: {
  label: string;
  onPress(): void;
  primary?: boolean;
  gold?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const filled = props.primary || props.gold;
  return (
    <Pressable
      disabled={props.disabled || props.loading}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.btn,
        !filled && styles.btnNeutral,
        props.primary && { backgroundColor: UI.accent, shadowColor: '#1A5EC2', borderWidth: 0 },
        props.gold && { backgroundColor: UI.gold, shadowColor: '#D98E00', borderWidth: 0 },
        { opacity: props.disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      {props.loading ? (
        <ActivityIndicator color={filled ? '#FFFFFF' : UI.text} />
      ) : (
        <Text style={[styles.btnText, filled && { color: '#FFFFFF' }]}>{props.label}</Text>
      )}
    </Pressable>
  );
}

export function TextLink({ label, onPress }: { label: string; onPress(): void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{ alignSelf: 'center', marginTop: 12 }}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

/** Para sayaçlarının "+" düğmesi nereye gider (App sağlar): coin/elmas → Market Elmas, bilet → Sandıklar */
export const MoneyNav = createContext<((kind: FlyKind) => void) | null>(null);
export const useMoneyNav = () => useContext(MoneyNav);

export interface Money3 {
  coins: number;
  gems: number;
  tickets: number;
}

const PILL_ICON: Record<FlyKind, keyof typeof ICONS> = { coins: 'coin', gems: 'gem', tickets: 'ticket' };
const PILL_COLOR: Record<FlyKind, string> = { coins: '#C27C00', gems: '#2A6FD6', tickets: '#1F9D5A' };

/** Tek para sayacı: uçan paraların hedefi; para gelince zıplar */
export function Pill({ kind, value, onPress, small }: { kind: FlyKind; value: number; onPress?(): void; small?: boolean }) {
  const fly = useFlyCoins();
  const nav = useMoneyNav();
  const ref = useRef<ViewRef>(null);
  const scale = fly ? fly.bumps[kind].interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) : 1;
  const press = onPress ?? (nav ? () => nav(kind) : undefined);
  return (
    <Pressable onPress={press} disabled={!press} hitSlop={6}>
      <Animated.View
        ref={ref}
        onLayout={() => fly?.setTarget(ref.current, kind)}
        style={[styles.coinPill, small && styles.pillSmall, { transform: [{ scale }] }]}
      >
        <Image source={ICONS[PILL_ICON[kind]]} style={small ? styles.iconSmall : styles.coinIcon} />
        <Text style={[styles.coins, { color: PILL_COLOR[kind] }, small && { fontSize: 13 }]}>{num(value)}</Text>
        {press && !small && <Text style={styles.coinPlus}>+</Text>}
      </Animated.View>
    </Pressable>
  );
}

/** Coin sayacı (oyun ekranı gibi dar yerler) */
export function Coins({ coins, onPress }: { coins: number; onPress?(): void }) {
  return <Pill kind="coins" value={coins} onPress={onPress} />;
}

/** Üç para yan yana: coin, elmas, bilet */
export function MoneyBar({ money, small }: { money: Money3; small?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
      <Pill kind="coins" value={money.coins} small={small} />
      <Pill kind="gems" value={money.gems} small={small} />
      <Pill kind="tickets" value={money.tickets} small={small} />
    </View>
  );
}

/** Sekme ekranlarının üst başlığı: solda başlık, sağda üç para */
export function TabHeader({ title, money }: { title: string; money: Money3 }) {
  return (
    <View style={styles.tabHeader}>
      <Text style={styles.tabTitle} numberOfLines={1}>
        {title}
      </Text>
      <MoneyBar money={money} small />
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?(): void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  return <View style={[styles.card, style]}>{children}</View>;
}

export const kit = StyleSheet.create({
  cardTitle: { color: UI.text, fontSize: 16, fontWeight: '800' },
  cardSub: { color: UI.dim, fontSize: 13, marginTop: 3 },
  section: { color: UI.dim, fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
});

const styles = StyleSheet.create({
  btn: {
    alignSelf: 'stretch',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: UI.panel,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: UI.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  // Beyaz kart üzerinde düğme olduğu belli olsun: mavi tonlu zemin + çerçeve
  btnNeutral: { backgroundColor: '#E6F0FD', borderWidth: 2, borderColor: '#B4CEF2', shadowColor: '#B4CEF2' },
  btnText: { color: UI.text, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  link: { color: UI.dim, fontSize: 14, textDecorationLine: 'underline' },
  coins: { color: UI.gold, fontSize: 15, fontWeight: '900' },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: UI.panel,
    borderRadius: 14,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 3,
    shadowColor: UI.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
  },
  pillSmall: { paddingRight: 8, gap: 4, paddingVertical: 2 },
  coinIcon: { width: 20, height: 20 },
  iconSmall: { width: 18, height: 18 },
  coinPlus: {
    color: '#FFFFFF',
    backgroundColor: UI.accent,
    fontSize: 14,
    fontWeight: '900',
    width: 18,
    height: 18,
    borderRadius: 9,
    textAlign: 'center',
    lineHeight: 18,
    overflow: 'hidden',
    marginLeft: 2,
  },
  tabHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  tabTitle: { color: UI.text, fontSize: 22, fontWeight: '900', flexShrink: 1 },
  card: {
    backgroundColor: UI.panel,
    borderRadius: 20,
    padding: 14,
    shadowColor: UI.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
});
