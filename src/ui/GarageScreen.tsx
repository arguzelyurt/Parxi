import React, { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useLayout } from './layout';
import { CAR_MODELS, carBonusPct, CarModel, COLLECTION_MILESTONES, nextCar, SPECIAL_CARS } from '../core/garage';
import { itemById } from '../core/market';
import { UI } from '../game/palette';
import { Progress } from '../game/storage';
import { Key, t } from '../i18n';
import CarArt from './CarArt';
import { Showcase } from './Showcase';
import { Btn, TabHeader } from './kit';
import Sheet from './Sheet';

export const carName = (key: string): string => t(`car.${key}` as Key);

export type Tier = 'common' | 'rare' | 'epic' | 'legend';
/** Açıldığı seviyeye göre nadirlik: güzel modeller ileride */
export const tierOf = (m: CarModel): Tier =>
  m.special
    ? (itemById(`garage:${m.key}`)?.rarity ?? 'rare')
    : m.level < 30 ? 'common' : m.level < 100 ? 'rare' : m.level < 200 ? 'epic' : 'legend';
export const TIER_COLOR: Record<Tier, string> = { common: UI.dim, rare: UI.accent, epic: '#B98CFF', legend: UI.gold };

/** Bitirilen en yüksek seviye */
export const levelsDone = (p: Progress): number => p.level - 1;

export default function GarageScreen({
  progress,
  onShop,
  onFavorite,
  onMarket,
  onClaimMilestone,
  fresh = [],
}: {
  /** Garaja yeni girmiş, henüz görülmemiş arabalar ("YENİ" rozeti) */
  fresh?: string[];
  progress: Progress;
  onShop(): void;
  onFavorite(key: string): void;
  /** Özel arabayı almak için markete git */
  onMarket(): void;
  onClaimMilestone(count: number): void;
}) {
  const { width, tablet } = useLayout();
  const cols = tablet ? 3 : 2;
  const tile = Math.floor((width - 24 * 2 - 12 * (cols - 1)) / cols);
  const done = levelsDone(progress);
  const open = CAR_MODELS.filter((m) => m.level <= Math.max(1, done)).length;
  const next = nextCar(done);
  const [open_, setOpen] = useState<CarModel | null>(null);
  const isUnlocked = (m: CarModel) => (m.special ? progress.owned.includes(`garage:${m.key}`) : m.level <= Math.max(1, done));
  const specialOwned = SPECIAL_CARS.filter(isUnlocked).length;
  const renderTile = (m: CarModel) => {
    const unlocked = isUnlocked(m);
    const fav = progress.favoriteCar === m.key;
    const price = m.special ? itemById(`garage:${m.key}`)?.price : 0;
    return (
      <Pressable key={m.key} onPress={() => setOpen(m)} style={[styles.tile, { width: tile }, unlocked && tierOf(m) !== 'common' && { borderColor: TIER_COLOR[tierOf(m)] + '99', backgroundColor: TIER_COLOR[tierOf(m)] + '1F' }, fav && styles.tileFav, fresh.includes(m.key) && styles.tileNew]}>
        {fresh.includes(m.key) && <Text style={styles.newBadge}>{t('market.new')}</Text>}
        <View style={{ height: tile * 0.5, justifyContent: 'center' }}>
          <CarArt model={m} width={tile - 28} silhouette={!unlocked && !m.special} />
        </View>
        <Text style={[styles.name, !unlocked && { color: UI.dim }]}>{unlocked || m.special ? carName(m.key) : '???'}</Text>
        <Text style={[styles.meta, fav && { color: UI.accent }]}>
          {!unlocked
            ? m.special
              ? `🛒 ● ${price}`
              : '🔒 ' + t('garage.locked', { n: m.level })
            : fav
              ? t('garage.favorite')
              : ' '}
        </Text>
        <Text style={[styles.tier, { color: TIER_COLOR[tierOf(m)] }]}>{t(`garage.tier.${tierOf(m)}` as Key)}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <TabHeader title={t('garage.title')} money={progress} />
      <ScrollView contentContainerStyle={styles.root}>
        <View style={styles.summary}>
          <Text style={styles.count}>{t('garage.count', { a: open, b: CAR_MODELS.length })}</Text>
          {next && <Text style={styles.next}>{t('garage.next', { n: next.level })}</Text>}
        </View>
        <View style={styles.grid}>{CAR_MODELS.map(renderTile)}</View>
        <View style={[styles.summary, { marginTop: 10 }]}>
          <Text style={styles.count}>{t('garage.special')}</Text>
          <Text style={styles.next}>
            {specialOwned}/{SPECIAL_CARS.length}
          </Text>
        </View>
        <View style={styles.grid}>{SPECIAL_CARS.map(renderTile)}</View>
        <View style={[styles.summary, { marginTop: 10 }]}>
          <Text style={styles.count}>{t('garage.collection')}</Text>
          <Text style={styles.next}>
            {open + specialOwned}/{CAR_MODELS.length + SPECIAL_CARS.length}
          </Text>
        </View>
        {COLLECTION_MILESTONES.map((ms) => {
          const got = progress.garageClaimed.includes(ms.count);
          const ready = !got && open + specialOwned >= ms.count;
          return (
            <View key={ms.count} style={[styles.summary, { opacity: got ? 0.5 : 1 }]}>
              <Text style={styles.count}>
                {got ? '✓ ' : ready ? '🎁 ' : '🔒 '}
                {t('garage.milestone', { n: ms.count })} · {ms.coins}● · {ms.gems}💎
              </Text>
              {ready && (
                <Pressable onPress={() => onClaimMilestone(ms.count)} hitSlop={8}>
                  <Text style={[styles.next, { color: UI.accent }]}>{t('garage.claim')}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
        <Text style={styles.more}>{t('garage.more')}</Text>
      </ScrollView>
      <Sheet visible={!!open_} onClose={() => setOpen(null)}>
        {open_ && (
          <CarDetail
            m={open_}
            unlocked={isUnlocked(open_)}
            fav={progress.favoriteCar === open_.key}
            left={open_.level - done}
            owned={open + specialOwned}
            width={width - 96}
            onFavorite={() => {
              onFavorite(open_.key);
              setOpen(null);
            }}
            onClose={() => setOpen(null)}
            onMarket={() => {
              setOpen(null);
              onMarket();
            }}
          />
        )}
      </Sheet>
    </View>
  );
}

function CarDetail(p: {
  m: CarModel;
  unlocked: boolean;
  fav: boolean;
  left: number;
  owned: number;
  width: number;
  onFavorite(): void;
  onClose(): void;
  onMarket(): void;
}) {
  const tier = tierOf(p.m);
  return (
    <>
      <Text style={[styles.tier, { color: TIER_COLOR[tier], fontSize: 13 }]}>{t(`garage.tier.${tier}` as Key)}</Text>
      <Text style={styles.detailName}>{p.unlocked || p.m.special ? carName(p.m.key) : '???'}</Text>
      <View style={{ marginVertical: 18 }}>
        <Showcase model={p.m} width={p.width} silhouette={!p.unlocked && !p.m.special} glow={TIER_COLOR[tierOf(p.m)]} />
      </View>
      <Text style={styles.detailSub}>
        {p.m.special
          ? p.unlocked
            ? t('garage.specialOwned')
            : t('garage.specialSub')
          : p.unlocked
          ? p.m.level <= 1
            ? t('garage.starter')
            : t('garage.unlockedAt', { n: p.m.level })
          : t('garage.lockedAt', { n: p.m.level, left: p.left })}
      </Text>
      {p.unlocked && (
        <Text style={[styles.detailSub, { marginTop: 4 }]}>
          {carBonusPct(p.m.key) > 0 ? t('garage.bonus', { n: carBonusPct(p.m.key) }) : t('garage.bonusNone')}
        </Text>
      )}
      <View style={{ height: 8 }} />
      {p.unlocked && (
        <Btn
          label={'↗ ' + t('garage.share')}
          onPress={() =>
            Share.share({ message: t('garage.shareMsg', { name: carName(p.m.key), a: p.owned, b: CAR_MODELS.length + SPECIAL_CARS.length }) }).catch(() => {})
          }
        />
      )}
      {p.unlocked && !p.fav && <Btn label={t('garage.setFavorite')} primary onPress={p.onFavorite} />}
      {!p.unlocked && p.m.special && <Btn label={t('garage.toMarket')} primary onPress={p.onMarket} />}
      {p.unlocked && p.fav && <Text style={[styles.detailSub, { color: UI.accent, marginVertical: 8 }]}>{t('garage.favorite')}</Text>}
      <Btn label={t('garage.close')} onPress={p.onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 24, paddingBottom: 24, gap: 12 },
  sub: { color: UI.dim, fontSize: 13 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { color: UI.text, fontWeight: '800', fontSize: 15 },
  next: { color: UI.gold, fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    backgroundColor: UI.panel,
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tileFav: { borderColor: UI.accent },
  tileNew: { borderColor: UI.danger },
  newBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: UI.danger, color: '#fff', fontSize: 11, fontWeight: '900', paddingHorizontal: 7, paddingVertical: 1, borderRadius: 7, overflow: 'hidden', zIndex: 2 },
  name: { color: UI.text, fontWeight: '800', fontSize: 15, marginTop: 8 },
  meta: { color: UI.gold, fontSize: 12, marginTop: 2 },
  tier: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 2 },
  detailName: { color: UI.text, fontSize: 26, fontWeight: '900', marginTop: 2 },
  detailSub: { color: UI.dim, fontSize: 14, textAlign: 'center' },
  more: { color: UI.dim, fontSize: 12, textAlign: 'center', marginTop: 8 },
});
