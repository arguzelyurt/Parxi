import React, { useState, useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { CAR_MODELS, carByKey } from '../core/garage';
import { isHardLevel } from '../core/generator';
import { mapOfLevel, MAX_LEVEL } from '../core/maps';
import { GEM_PIGGY } from '../core/prices';
import { canClaimChest, canClaimMission, MissionState } from '../core/missions';
import { settleLives } from '../core/lives';
import { UI } from '../game/palette';
import { starterOfferActive } from '../game/purchases';
import { Progress } from '../game/storage';
import { Key, t } from '../i18n';
import { MoneyBar } from './kit';
import { WeeklyState, weeklyReady } from '../core/weekly';
import { coinX2Active, infiniteLivesActive } from '../game/economy';
import { LivesPill, useNow } from './Lives';
import { Wiggle } from './MissionsPanel';
import { AnimatedLogo, Showcase } from './Showcase';
import { ICONS } from './icons';
import { AD_MONEY } from '../core/prices';
import { Drift, Pop, useReduceMotion } from './anim';
import { useLayout } from './layout';

interface Props {
  progress: Progress;
  todayKey: string;
  onPlay(): void;
  onDaily(): void;
  onGarage(): void;
  onMap(): void;
  onShop(): void;
  onLives(): void;
  onWheel(): void;
  onJar(): void;
  /** Bugünün Günlük Otopark'ı bekliyor */
  dailyNew: boolean;
  wheelFree: boolean;
  missions: MissionState;
  weekly: WeeklyState;
  onMissions(): void;
  /** Bildirim ışıkları */
  dots: { garage: boolean; map: boolean };
  /** Reklam izle, para al (marketteki ile aynı günlük hak) */
  adLeft: number;
  adAvailable: boolean;
  onAdMoney(kind: 'coins' | 'tickets'): Promise<boolean>;
}

/**
 * Ana sayfa (Faz 6 Aşama A):
 * Açık renkli, canlı ve ASMR temelli gökyüzü & çimen zemini, kayan bulutlar, güneş,
 * zıplayan Parxi logosu, süzülen vitrin arabası, beyaz "kaldığın yerden" kartı,
 * ışık geçen "Oyna" düğmesi ve 4'lü kısayollar (Günlük, Görevler, Sandık, Temalar).
 */
export default function HomeScreen(p: Props) {
  const { progress } = p;
  const { width } = useLayout();
  const now = useNow(1000);
  const [adBusy, setAdBusy] = useState(false);
  const n = Math.min(progress.level, MAX_LEVEL);
  const map = mapOfLevel(n);
  const inMap = Math.max(1, n - map.first);
  const m = p.missions;
  const missionReady = m.missions.some((_, i) => canClaimMission(m, i)) || canClaimChest(m) || weeklyReady(p.weekly);
  const starter = starterOfferActive(progress, now);
  const lives = infiniteLivesActive(progress, now) ? 5 : settleLives(progress.lives, now).count;
  const reduceMotion = useReduceMotion();

  // "Oyna" düğmesi ışık şeridi (3 s'de bir skewX(-20deg) beyaz şerit)
  const shine = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      shine.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shine, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(2000),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shine, reduceMotion]);

  const shineTranslate = shine.interpolate({
    inputRange: [0, 1],
    outputRange: [-160, 360],
  });

  return (
    <View style={styles.container}>
      {/* Arka plan: Gökyüzü, çimen, tepe kavisi, kayan bulutlar ve güneş */}
      <View style={styles.bgSky} pointerEvents="none">
        {/* Alt çimen */}
        <View style={styles.bgGrass} />
        {/* Tepe kavisi */}
        <View style={styles.bgHill} />
        {/* Kayan bulutlar */}
        <Drift from={-160} to={width + 100} ms={24000} style={styles.cloud1}>
          <View style={styles.cloudShape1} />
        </Drift>
        <Drift from={-160} to={width + 100} ms={31000} offset={0.4} style={styles.cloud2}>
          <View style={styles.cloudShape2} />
        </Drift>
        {/* Güneş */}
        <View style={styles.sunOuter}>
          <View style={styles.sunInner} />
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {/* Üst çubuk: Canlar ve Paralar */}
        <View style={styles.topBar}>
          <LivesPill lives={progress.lives} compact infiniteUntil={progress.boosts.infiniteLivesUntil} onPress={p.onLives} />
          <View style={styles.topRight}>
            {starter && (
              <Pressable onPress={p.onShop} style={styles.offerBadge}>
                <Text style={styles.offerText}>🎁</Text>
              </Pressable>
            )}
            <MoneyBar money={progress} small />
          </View>
        </View>

        {/* Canlı Parxi Başlığı */}
        <View style={styles.headerArea}>
          <AnimatedLogo size={44} />
        </View>

        {/* Vitrin Arabası */}
        <Pressable onPress={p.onGarage} style={styles.showcaseWrap}>
          <Showcase model={carByKey(progress.favoriteCar)} width={Math.min(260, width * 0.68)} />
        </Pressable>

        {/* "Kaldığın Yerden" Kartı */}
        <View style={styles.journeyCard}>
          <Pressable onPress={p.onMap} style={styles.journeyHead}>
            <View style={styles.floorBadge}>
              <Text style={styles.floorBadgeText}>{map.icon}</Text>
            </View>
            <View style={styles.journeyInfo}>
              <Text style={styles.journeyKicker}>{t('map.floor', { n: map.index + 1 })}</Text>
              <Text style={styles.journeyTitle}>
                {t(`map.${map.key}` as Key)} · {inMap}/{map.size}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(10, (inMap / map.size) * 100))}%` }]} />
            </View>
          </Pressable>

          {/* Oyna Düğmesi */}
          <Pop k={1.03} ms={900}>
            <Pressable
              onPress={p.onPlay}
              style={({ pressed }) => [
                styles.playBtn,
                lives === 0 && { backgroundColor: UI.panelHi },
                pressed && { opacity: 0.9 },
              ]}
            >
              {/* Işık şeridi */}
              {!reduceMotion && lives > 0 && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.shineBar,
                    {
                      transform: [{ translateX: shineTranslate }, { skewX: '-20deg' }],
                    },
                  ]}
                />
              )}
              <Text style={[styles.playBtnText, lives === 0 && { color: UI.text }]}>
                {lives > 0 ? t('home.playLevel', { n }) : `❤ ${t('home.noLives')}`}
              </Text>
            </Pressable>
          </Pop>
        </View>

        {/* Reklam izle, coin / bilet al */}
        {p.adLeft > 0 && (
          <View style={styles.adCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.piggyTitle}>{t('adMoney.title')}</Text>
              <Text style={styles.piggySub}>
                {p.adAvailable ? t('adMoney.left', { n: p.adLeft, max: AD_MONEY.perDay }) : t('game.adLoading')}
              </Text>
            </View>
            {(['coins', 'tickets'] as const).map((k) => (
              <Pressable
                key={k}
                disabled={!p.adAvailable || adBusy}
                accessibilityRole="button"
                onPress={async () => {
                  setAdBusy(true);
                  await p.onAdMoney(k);
                  setAdBusy(false);
                }}
                style={[styles.adCardBtn, (!p.adAvailable || adBusy) && { opacity: 0.4 }]}
              >
                <Text style={styles.adCardText}>▶ +{k === 'coins' ? AD_MONEY.coins : AD_MONEY.tickets}</Text>
                <Image source={ICONS[k === 'coins' ? 'coin' : 'ticket']} style={{ width: 18, height: 18 }} />
              </Pressable>
            ))}
          </View>
        )}

        {/* 4'lü Kısayol Kartları (64 pt) */}
        <View style={styles.shortcutsRow}>
          {/* Günlük */}
          <Pressable onPress={p.onDaily} style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}>
            <Image source={ICONS.calendar} style={styles.shortcutIcon} />
            <Text style={styles.shortcutLabel}>{t('home.daily')}</Text>
            {p.dailyNew && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifText}>!</Text>
              </View>
            )}
          </Pressable>

          {/* Görevler */}
          <Pressable onPress={p.onMissions} style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}>
            <Wiggle on={missionReady}>
              <Image source={ICONS.missions} style={styles.shortcutIcon} />
            </Wiggle>
            <Text style={styles.shortcutLabel}>{t('home.missions')}</Text>
            {missionReady && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifText}>!</Text>
              </View>
            )}
          </Pressable>

          {/* Sandık */}
          <Pressable onPress={p.onShop} style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}>
            <Wiggle on={true}>
              <Image source={ICONS['chest-gold']} style={styles.shortcutIcon} />
            </Wiggle>
            <Text style={styles.shortcutLabel}>{t('home.chest')}</Text>
          </Pressable>

          {/* Şans Çarkı */}
          <Pressable onPress={p.onWheel} style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}>
            <Wiggle on={p.wheelFree}>
              <Image source={ICONS.wheel} style={styles.shortcutIcon} />
            </Wiggle>
            <Text style={styles.shortcutLabel}>{p.wheelFree ? t('home.wheelFree') : t('home.wheel')}</Text>
            {p.wheelFree && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifText}>!</Text>
              </View>
            )}
          </Pressable>

          {/* Temalar */}
          <Pressable onPress={p.onGarage} style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}>
            <View style={styles.themesIconWrap}>
              <View style={[styles.paletteDot, { backgroundColor: '#FF5A5F', left: 4, top: 4 }]} />
              <View style={[styles.paletteDot, { backgroundColor: '#3A86FF', right: 4, top: 4 }]} />
              <View style={[styles.paletteDot, { backgroundColor: '#22C27A', right: 4, bottom: 4 }]} />
              <View style={[styles.paletteDot, { backgroundColor: '#8B5CF6', left: 4, bottom: 4 }]} />
            </View>
            <Text style={styles.shortcutLabel}>{t('market.tab.theme')}</Text>
          </Pressable>
        </View>

        {/* Elmas Kumbarası Kartı (Floxi tarzı) */}
        <Pressable
          onPress={p.onJar}
          style={({ pressed }) => [styles.piggyCard, pressed && { opacity: 0.9 }]}
        >
          <View style={styles.piggyIconWrap}>
            <Image source={ICONS.jar} style={{ width: 40, height: 40 }} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={styles.piggyTitle}>{t('home.gemPiggyTitle')}</Text>
              <View style={styles.piggyGemPill}>
                <Image source={ICONS.gem} style={{ width: 14, height: 14 }} />
                <Text style={styles.piggyGemText}>
                  {progress.piggy}/{GEM_PIGGY.cap}
                </Text>
              </View>
            </View>
            <View style={styles.piggyBarTrack}>
              <View
                style={[
                  styles.piggyBarFill,
                  { width: `${Math.min(100, Math.max(4, (progress.piggy / GEM_PIGGY.cap) * 100))}%` },
                ]}
              />
            </View>
            <Text style={styles.piggySub}>
              {progress.level < GEM_PIGGY.unlockLevel
                ? t('home.gemPiggyLocked', { n: GEM_PIGGY.unlockLevel })
                : progress.piggy >= GEM_PIGGY.cap
                  ? t('home.gemPiggyFull')
                  : t('home.gemPiggySub')}
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bg, position: 'relative' },
  content: { paddingBottom: 24 },

  adCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: '#FFF4CC',
    borderWidth: 2,
    borderColor: '#FFD23F',
  },
  adCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFD23F',
  },
  adCardText: { fontWeight: '800', color: UI.text },

  // Arka plan elemanları
  bgSky: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  bgGrass: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 300, backgroundColor: UI.grass },
  bgHill: { position: 'absolute', left: -40, right: -40, bottom: 250, height: 90, borderRadius: 45, backgroundColor: '#B8E0C1' },
  cloud1: { position: 'absolute', top: 120, left: 0 },
  cloudShape1: { width: 130, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', opacity: 0.9 },
  cloud2: { position: 'absolute', top: 210, left: 0 },
  cloudShape2: { width: 90, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', opacity: 0.8 },
  sunOuter: {
    position: 'absolute',
    top: 70,
    right: 26,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFD23F',
    borderWidth: 8,
    borderColor: 'rgba(255,210,63,0.25)',
  },
  sunInner: { flex: 1, borderRadius: 27, backgroundColor: '#FFD23F' },

  // Üst çubuk
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offerBadge: { backgroundColor: UI.gold, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4 },
  offerText: { fontSize: 14 },

  // Başlık ve Vitrin
  headerArea: { alignItems: 'center', marginTop: 14 },
  showcaseWrap: { alignItems: 'center', marginTop: 6, height: 130, justifyContent: 'flex-end' },

  // Kaldığın Yerden Kartı
  journeyCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 12,
    shadowColor: 'rgba(31,42,68,0.10)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    gap: 10,
  },
  journeyHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  floorBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFE7A3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorBadgeText: { fontWeight: '900', color: '#C27C00', fontSize: 16 },
  journeyInfo: { flex: 1 },
  journeyKicker: { fontSize: 11, fontWeight: '900', color: '#6B7A99', letterSpacing: 0.5 },
  journeyTitle: { fontSize: 17, fontWeight: '900', color: '#1F2A44', marginTop: 1 },
  progressTrack: { height: 8, width: 80, borderRadius: 4, backgroundColor: '#E8EEF7', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#22C27A' },

  // Oyna Düğmesi
  playBtn: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#FFB020',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D98E00',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  playBtnText: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  shineBar: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 60,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },

  // 4'lü Kısayol Kartları
  shortcutsRow: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 14,
  },
  shortcutCard: {
    flex: 1,
    height: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    shadowColor: 'rgba(31,42,68,0.08)',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    position: 'relative',
  },
  shortcutIcon: { width: 34, height: 34 },
  shortcutLabel: { fontSize: 12, fontWeight: '800', color: '#1F2A44' },
  notifBadge: {
    position: 'absolute',
    top: -5,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF5A5F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', lineHeight: 18 },

  themesIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFEFA8',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteDot: { position: 'absolute', width: 7, height: 7, borderRadius: 3.5 },

  piggyCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#FCE1EC',
    shadowColor: 'rgba(36,49,76,0.08)',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  piggyIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  piggyTitle: { fontSize: 15, fontWeight: '900', color: UI.text },
  piggyGemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF4FC',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  piggyGemText: { fontSize: 12, fontWeight: '900', color: UI.accent },
  piggyBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F3EBF2',
    overflow: 'hidden',
  },
  piggyBarFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F48FB1',
  },
  piggySub: { fontSize: 11.5, fontWeight: '700', color: UI.dim },
});
