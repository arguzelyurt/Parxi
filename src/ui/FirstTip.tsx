// Parxi - İlk giriş yönlendirmeleri (FirstTip.tsx)
// Her ekran ilk açıldığında kısa bir açıklama gösterir; "Anladım" denince bir daha çıkmaz.
// Görüldüğü `progress.seenIntro` içinde 'tip:<anahtar>' olarak saklanır.

import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { UI } from '../game/palette';
import { t as tr } from '../i18n';

type K = Parameters<typeof tr>[0];
const t = (k: string) => tr(k as K);

/** Her ekranın kaç adımı olduğu; metinler i18n'de `tip.<anahtar>.<n>.t / .b / .i` */
export const TIP_STEPS: Record<string, number> = {
  home: 4,
  map: 1,
  daily: 1,
  market: 1,
  garage: 1,
  settings: 1,
  wheel: 1,
};

export const tipId = (key: string) => `tip:${key}`;
export const tipSeen = (seen: string[], key: string) => seen.includes(tipId(key));

export default function FirstTip({ tipKey, onDone, inline }: { tipKey: string; onDone(): void; inline?: boolean }) {
  const total = TIP_STEPS[tipKey] ?? 1;
  const [i, setI] = useState(1);
  const last = i >= total;
  const card = (
    <View style={[styles.card, inline && styles.inlineCard]}>
      <Text style={styles.icon}>{t(`tip.${tipKey}.${i}.i`)}</Text>
      <Text style={styles.title}>{t(`tip.${tipKey}.${i}.t`)}</Text>
      <Text style={styles.body}>{t(`tip.${tipKey}.${i}.b`)}</Text>
      {total > 1 && (
        <View style={styles.dots}>
          {Array.from({ length: total }, (_, k) => (
            <View key={k} style={[styles.dot, k + 1 === i && styles.dotOn]} />
          ))}
        </View>
      )}
      <View style={styles.row}>
        {total > 1 && !last && (
          <Pressable onPress={onDone} hitSlop={8}>
            <Text style={styles.skip}>{t('tip.skip')}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => (last ? onDone() : setI(i + 1))} style={({ pressed }) => [styles.btn, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="button">
          <Text style={styles.btnText}>{last ? t('tip.ok') : t('tip.next')}</Text>
        </Pressable>
      </View>
    </View>
  );
  if (inline) return card;
  return <View style={styles.overlay}>{card}</View>;
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(31,42,68,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 999, elevation: 30 },
  card: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 24, paddingHorizontal: 22, paddingVertical: 20, alignItems: 'center', gap: 8, borderWidth: 3, borderColor: '#FFE08A' },
  inlineCard: { borderRadius: 18, paddingVertical: 14, marginBottom: 10 },
  icon: { fontSize: 40 },
  title: { color: UI.text, fontSize: 21, fontWeight: '900', textAlign: 'center' },
  body: { color: UI.text, fontSize: 15, fontWeight: '600', textAlign: 'center', lineHeight: 21, opacity: 0.85 },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D9E2F0' },
  dotOn: { backgroundColor: '#FFB020', width: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, marginTop: 8 },
  skip: { color: '#8592AD', fontSize: 15, fontWeight: '800' },
  btn: { backgroundColor: '#FFB020', borderRadius: 16, paddingHorizontal: 28, paddingVertical: 11, borderBottomWidth: 4, borderBottomColor: '#D98A00' },
  btnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
});
