// Her ekranın en altında sabit banner (320x50). Kendi şeridinde durur, hiçbir düğmenin üstüne binmez.
// "Reklamsız" alınmışsa görünmez. TEST_ADS / geliştirmede reklam gelmese de yeri çizilir.
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { TEST_ADS } from '../config';
import * as Ads from '../services/ads';
import { UI } from '../game/palette';

export const BANNER_H = 54;
const SHOW_SLOT = __DEV__ || TEST_ADS;

export default function AdBanner({ removeAds }: { removeAds: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // Reklam yüklenemezse 60 sn sonra yeniden dene
  useEffect(() => {
    if (!failed) return;
    const id = setTimeout(() => setFailed(false), 60_000);
    return () => clearTimeout(id);
  }, [failed]);
  if (removeAds) return null;
  const setup = Ads.bannerSetup();
  if (!SHOW_SLOT && !setup) return null;
  return (
    <View style={styles.strip}>
      {SHOW_SLOT && !loaded && (
        <View style={styles.slot}>
          <Text style={styles.label}>BANNER 320×50</Text>
        </View>
      )}
      {setup && !failed && (
        <setup.lib.BannerAd
          unitId={setup.unitId}
          size={setup.lib.BannerAdSize.BANNER}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => {
            setLoaded(false);
            setFailed(true);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: BANNER_H, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  slot: { position: 'absolute', width: 320, height: 50, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: UI.dim, borderRadius: 6 },
  label: { color: UI.dim, fontSize: 12, fontWeight: '800' },
});
