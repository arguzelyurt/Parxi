// Durağın tentesi.
// Yolcu başları RiderHead.tsx'te.

import React from 'react';
import { Image, View } from 'react-native';

// Tente görselleri scripts/fit_stops.py ile üretilir; oran = genişlik / yükseklik
const ROOFS = {
  klasik: { img: require('../../assets/stops/klasik.png'), ratio: 1200 / 109 },
  tramvay: { img: require('../../assets/stops/tramvay.png'), ratio: 1200 / 86 },
  kumsal: { img: require('../../assets/stops/kumsal.png'), ratio: 1200 / 81 },
  kis: { img: require('../../assets/stops/kis.png'), ratio: 1200 / 130 },
  havalimani: { img: require('../../assets/stops/havalimani.png'), ratio: 1200 / 83 },
};

/** Durağın üstündeki tente. `bleed`: kartın yan iç boşluğu kadar dışa taşar. */
export function StopRoof({ roof, bleed = 0 }: { roof: keyof typeof ROOFS; bleed?: number }) {
  return (
    <View pointerEvents="none" style={{ alignSelf: 'stretch', marginHorizontal: -bleed, aspectRatio: ROOFS[roof].ratio }}>
      <Image source={ROOFS[roof].img} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
