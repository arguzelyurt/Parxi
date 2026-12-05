// Elmas Kavanozu penceresi: kilitliyken açıklama; açıldıktan sonra içindeki elmaslar için satın alma.
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import Sheet from './Sheet';
import { Btn } from './kit';
import { ICONS } from './icons';
import { ECONOMY, PRODUCTS } from '../core/monetization';
import { priceFor } from '../services/iap';
import { UI } from '../game/palette';
import { num, t } from '../i18n';

const J = ECONOMY.piggy;

export default function JarSheet(p: { visible: boolean; level: number; gems: number; onBuy(): void; onClose(): void }) {
  const locked = p.level <= J.unlockLevel;
  const ready = p.gems >= J.minBreak;
  return (
    <Sheet visible={p.visible} onClose={p.onClose}>
      <Image source={ICONS.jar} style={{ width: 110, height: 110 }} />
      <Text style={styles.title}>{t('home.gemPiggyTitle')}</Text>
      <View style={styles.amount}>
        <Image source={ICONS.gem} style={{ width: 30, height: 30 }} />
        <Text style={styles.n}>{locked ? t('jar.upTo', { n: num(J.cap) }) : num(p.gems)}</Text>
      </View>
      <Text style={styles.body}>
        {locked ? t('jar.locked', { lv: J.unlockLevel, cap: J.cap, min: J.minBreak }) : t('jar.open', { min: J.minBreak, cap: J.cap })}
      </Text>
      <View style={{ alignSelf: 'stretch', marginTop: 10, gap: 8 }}>
        {!locked && (
          <Btn
            label={ready ? t('jar.buy', { n: num(p.gems), price: priceFor(PRODUCTS.piggy.id, PRODUCTS.piggy.usd) }) : t('jar.need', { n: num(J.minBreak - p.gems) })}
            gold
            disabled={!ready}
            onPress={() => {
              p.onClose();
              p.onBuy();
            }}
          />
        )}
        <Btn label={t('market.ok')} onPress={p.onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { color: UI.text, fontSize: 22, fontWeight: '900' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  n: { color: '#2A6FD6', fontSize: 26, fontWeight: '900' },
  body: { color: UI.dim, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 4 },
});
