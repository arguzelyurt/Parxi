import { useFlyCoins, ViewRef } from './FlyCoins';
import React, { useRef, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import {
  BuyResult,
  collectionCount,
  dailyDeals,
  Deal,
  Gift,
  giftFor,
  giftStreakFor,
  GiftState,
  canClaimGift,
  isEquipped,
  itemDesc,
  ItemKind,
  itemName,
  itemsOf,
  keyOf,
  MarketItem,
  msToNextDay,
  MYSTERY_PRICE,
  mysteryOdds,
  mysteryPool,
  ownsItem,
  priceFor,
  RARITIES,
  Rarity,
  Wallet,
} from '../core/market';
import { carByKey } from '../core/garage';
import { boosterName, Booster } from '../core/monetization';
import { Key, num, t } from '../i18n';
import { COLORS, UI } from '../game/palette';
import { carStyleFor, riderFor, stopFor, themeFor } from '../game/skins';
import { track } from '../services/analytics';
import { DockVehicle, PersonView, SkinCtx, VehicleView } from './GameScreen';
import { StopRoof } from './Cosmetics';
import { BalloonShape, WinFx } from './WinFx';
import CarArt from './CarArt';
import { TIER_COLOR } from './GarageScreen';
import { useLayout } from './layout';
import { Btn, Money3, TabHeader } from './kit';
import Sheet from './Sheet';
import { ChestsPage, GemsPage, PriceTag } from './MarketExtras';
import type { Reward } from '../core/chests';
import { ChestKind, gemPriceFor, THEME_PRICES } from '../core/prices';
import { PRODUCTS } from '../core/monetization';
import { priceFor as storePriceFor } from '../services/iap';
import { ICONS } from './icons';
import { Image } from 'react-native';
import Decor from './game/Decor';
import { playAmbience } from '../game/sound';

export type MarketPage = 'chests' | 'gems';
interface Props {
  wallet: Wallet;
  money: Money3;
  gift: GiftState;
  today: string;
  /** Açılışta gösterilecek sayfa (para sayaçlarının "+" düğmesi) */
  page?: MarketPage | null;
  /** Satın al (günün fırsatı fiyatıyla; gems: elmasla); sonucu döner */
  onBuy(id: string, gems?: boolean): BuyResult;
  onEquip(id: string): void;
  onGift(): Gift | null;
  onMystery(): Reward | null;
  onChest(kind: ChestKind): Reward | null;
  wheelFree: boolean;
  onSpin(): number | null;
  adLeft: number;
  adAvailable: boolean;
  onAdMoney(kind: 'coins' | 'tickets'): Promise<boolean>;
  now: number;
  starter: boolean;
  boosts: { infiniteLivesUntil: number; coinX2Until: number };
  shields: number;
  onIap(key: keyof typeof PRODUCTS): void;
  onGem(kind: 'infiniteLives' | 'coinX2' | 'shield' | 'trade'): boolean;
  /** Coin yetmeyince gerçek para dükkanı */
  onOpenShop(): void;
}

type Cat = Exclude<ItemKind, never> | MarketPage;
const CATS: { kind: ItemKind; icon: string }[] = [
  { kind: 'booster', icon: '⚡' },
  { kind: 'garage', icon: '🚙' },
  { kind: 'car', icon: '🎨' },
  { kind: 'rider', icon: '🧍' },
  { kind: 'theme', icon: '🌆' },
  { kind: 'stop', icon: '🚏' },
  { kind: 'fx', icon: '🎆' },
];
const catTitle = (k: Cat) => (k === 'car' ? t('market.cat.car') : k === 'chests' ? t('market.chestsShort') : k === 'gems' ? t('money.gems') : t(`market.tab.${k}` as Key));
const BOOSTERS: Booster[] = ['undo', 'hint', 'crane', 'extraSlot'];
const BOOSTER_ICON: Record<string, string> = { undo: '↶', hint: '💡', crane: '🏗', extraSlot: '＋' };
const ITEM_ICON: Partial<Record<string, string>> = {
  'rider:klasik': '🧍',
  'rider:sapka': '🎩',
  'rider:korsan': '🏴‍☠️',
  'rider:kedi': '🐱',
  'rider:kopek': '🐶',
  'rider:robot': '🤖',
  'rider:astronot': '🧑‍🚀',
  'rider:uzayli': '👽',
  'fx:sade': '✨',
  'fx:konfeti': '🎊',
  'fx:balon': '🎈',
  'fx:yildiz': '🌟',
  'fx:havai': '🎆',
};
const PREVIEW_COLORS = [5, 2, 0, 3];

const fmtTime = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const giftText = (g: Gift) =>
  [`● ${g.coins}`, ...Object.entries(g.boosters ?? {}).map(([k, v]) => `${BOOSTER_ICON[k]} ${v}`)].join('  ');

export default function MarketScreen(props: Props) {
  const { wallet, today } = props;
  const { width: screenW } = useLayout();
  const catW = Math.floor((screenW - 48 - 20) / 3);
  const [cat, setCat] = useState<Cat | null>(props.page ?? null);
  const fly = useFlyCoins();
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState<{ title: string; sub?: string; item?: MarketItem } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    track({ name: 'market_view', category: cat ?? 'home' });
  }, [cat]);

  const deals = useMemo(() => dailyDeals(today), [today]);

  const buy = (item: MarketItem, gems?: boolean) => {
    const price = gems ? (gemPriceFor(item) ?? 0) : priceFor(wallet, item, today);
    if ((gems ? wallet.gems : wallet.coins) < price) return gems ? setCat('gems') : props.onOpenShop();
    const r = props.onBuy(item.id, gems);
    if (!r.ok) return;
    track({ name: 'item_buy', item: item.id, price, deal: price !== item.price });
    if (r.setBonus) setToast({ title: t('market.setBonus', { n: r.setBonus }), item });
    else if (item.kind === 'garage') setToast({ title: t('market.inGarage'), item });
  };

  const header = (
    <TabHeader title={cat ? catTitle(cat) : t('market.title')} money={props.money} />
  );

  return (
    <View style={{ flex: 1 }}>
      {cat ? (
        <View style={{ flex: 1 }}>
          <Pressable onPress={() => setCat(null)} hitSlop={12} style={styles.back}>
            <Text style={styles.backText}>‹ {t('market.title')}</Text>
          </Pressable>
          {header}
          {cat === 'chests' ? (
            <ChestsPage
              money={props.money}
              onChest={props.onChest}
              onMystery={props.onMystery}
              wheelFree={props.wheelFree}
              onSpin={props.onSpin}
              adLeft={props.adLeft}
              adAvailable={props.adAvailable}
              onAdMoney={props.onAdMoney}
              onNeed={(k) => (k === 'coins' ? props.onOpenShop() : setCat(k === 'gems' ? 'gems' : 'chests'))}
            />
          ) : cat === 'gems' ? (
            <GemsPage
              money={props.money}
              now={props.now}
              starter={props.starter}
              boosts={props.boosts}
              shields={props.shields}
              onIap={props.onIap}
              onGem={props.onGem}
            />
          ) : cat === 'theme' ? (
            <ThemesView
              wallet={wallet}
              onBuy={buy}
              onEquip={props.onEquip}
              onIap={props.onIap}
              onOpenShop={props.onOpenShop}
              onOpenGems={() => setCat('gems')}
              onOpenChests={() => setCat('chests')}
            />
          ) : (
            <CategoryView kind={cat} wallet={wallet} today={today} onBuy={buy} onEquip={props.onEquip} />
          )}
        </View>
      ) : (
        <>
          {header}
          <ScrollView contentContainerStyle={styles.home}>
            <GiftBanner
              gift={props.gift}
              today={today}
              onClaim={(from) => {
                const g = props.onGift();
                if (!g) return;
                track({ name: 'daily_gift', streak: giftStreakFor(props.gift, today) });
                if (!fly) return;
                if (g.coins) fly.fly(from, g.coins);
                if (g.tickets) setTimeout(() => fly.fly(from, g.tickets!, undefined, 'tickets'), 120);
                Object.entries(g.boosters ?? {}).forEach(([k, v], i) =>
                  setTimeout(() => fly.fly(from, v as number, undefined, 'coins', { glyph: BOOSTER_ICON[k as keyof typeof BOOSTER_ICON] }), 240 + i * 120),
                );
              }}
            />

            <View style={styles.bigCards}>
              <Pressable onPress={() => setCat('chests')} style={({ pressed }) => [styles.bigCard, { borderColor: UI.gold }, pressed && { opacity: 0.85 }]}>
                <Image source={ICONS['chest-gold']} style={{ width: 52, height: 52 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bigTitle}>{t('market.chests')}</Text>
                  <Text style={styles.bigSub}>{props.wheelFree ? t('wheel.freeReady') : t('market.chestsSub')}</Text>
                </View>
                {props.wheelFree && <View style={styles.redDot} />}
              </Pressable>
              <Pressable onPress={() => setCat('gems')} style={({ pressed }) => [styles.bigCard, { borderColor: '#4FA3FF' }, pressed && { opacity: 0.85 }]}>
                <Image source={ICONS.gem} style={{ width: 48, height: 48 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bigTitle}>{t('money.gems')}</Text>
                  <Text style={styles.bigSub}>{t('market.gemsSub')}</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.rowHead}>
              <Text style={styles.h2}>{t('market.deals')}</Text>
              <Text style={styles.timer}>⏳ {fmtTime(msToNextDay(now))}</Text>
            </View>
            <View style={styles.deals}>
              {deals.map((d) => (
                <DealCard
                  key={d.item.id}
                  d={d}
                  owned={d.item.kind !== 'booster' && ownsItem(wallet, d.item)}
                  affordable={wallet.coins >= d.price}
                  onPress={() => buy(d.item)}
                />
              ))}
            </View>

            <Text style={styles.h2}>{t('market.categories')}</Text>
            <View style={styles.cats}>
              {CATS.map((c) => {
                const cnt = collectionCount(wallet, c.kind);
                const fresh = itemsOf(c.kind).some((m) => m.isNew && !ownsItem(wallet, m));
                return (
                  <Pressable key={c.kind} onPress={() => setCat(c.kind)} style={({ pressed }) => [styles.cat, { width: catW }, pressed && { opacity: 0.8 }]}>
                    {fresh && <Text style={styles.newBadge}>{t('market.new')}</Text>}
                    <Text style={styles.catIcon}>{c.icon}</Text>
                    <Text style={styles.catName} numberOfLines={1}>
                      {catTitle(c.kind)}
                    </Text>
                    <Text style={styles.catCount}>
                      {c.kind === 'booster' ? t('market.packs', { n: cnt.total }) : `${cnt.owned}/${cnt.total}`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>


          </ScrollView>
        </>
      )}



      <Sheet visible={!!toast} onClose={() => setToast(null)}>
        {toast && (
          <>
            <Text style={styles.toastTitle}>{toast.title}</Text>
            {toast.item && (
              <>
                <View style={{ height: 110, justifyContent: 'center', marginVertical: 8 }}>
                  <ItemThumb item={toast.item} size={1.6} />
                </View>
                <Text style={[styles.rarity, { color: TIER_COLOR[toast.item.rarity] }]}>{t(`garage.tier.${toast.item.rarity}` as Key)}</Text>
                <Text style={styles.toastItem}>{itemName(toast.item)}</Text>
              </>
            )}
            {toast.sub && <Text style={[styles.boxSub, { marginTop: 6 }]}>{toast.sub}</Text>}
            <View style={{ height: 10 }} />
            <Btn label={t('market.ok')} primary onPress={() => setToast(null)} />
          </>
        )}
      </Sheet>
    </View>
  );
}

function GiftBanner({ gift, today, onClaim }: { gift: GiftState; today: string; onClaim(from: ViewRef | null): void }) {
  const ref = useRef<ViewRef>(null);
  const can = canClaimGift(gift, today);
  const streak = giftStreakFor(gift, today);
  const g = giftFor(streak);
  return (
    <Pressable ref={ref} disabled={!can} onPress={() => onClaim(ref.current)} style={[styles.gift, !can && styles.giftDone]}>
      <Text style={{ fontSize: 40 }}>🎁</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.giftTitle, !can && { color: UI.text }]}>{t('market.gift')}</Text>
        <Text style={[styles.giftSub, !can && { color: UI.dim }]}>
          {can
            ? `${t('market.giftSub', { n: streak })} · ${giftText(g)}`
            : `✓ ${giftText(giftFor(gift.streak))} · ${t('reward.taken')}\n${t('market.giftDone')}: ${giftText(giftFor(gift.streak + 1))}`}
        </Text>
      </View>
      {can && (
        <View style={styles.giftBtn}>
          <Text style={styles.giftBtnText}>{t('market.giftTake')}</Text>
          <View style={styles.giftDot} />
        </View>
      )}
    </Pressable>
  );
}

function DealCard({ d, owned, affordable, onPress }: { d: Deal; owned: boolean; affordable: boolean; onPress(): void }) {
  return (
    <Pressable disabled={owned} onPress={onPress} style={({ pressed }) => [styles.deal, { borderColor: TIER_COLOR[d.item.rarity] }, pressed && { opacity: 0.85 }]}>
      <Text style={styles.pct}>-{d.pct}%</Text>
      <View style={{ height: 52, justifyContent: 'center' }}>
        <ItemThumb item={d.item} size={0.8} />
      </View>
      <Text style={styles.dealCat} numberOfLines={1}>
        {catTitle(d.item.kind)}
      </Text>
      <Text style={styles.dealName} numberOfLines={1}>
        {itemName(d.item)}
      </Text>
      {owned ? (
        <Text style={[styles.dealPrice, { color: UI.accent, marginTop: 14 }]}>✓ {t('market.owned')}</Text>
      ) : (
        <>
          <Text style={styles.oldPrice}>{num(d.item.price)}</Text>
          <Text style={[styles.dealPrice, !affordable && { color: UI.dim }]}>● {num(d.price)}</Text>
        </>
      )}
    </Pressable>
  );
}

function MysterySheet({ wallet, onOpen }: { wallet: Wallet; onOpen(): void }) {
  const odds = mysteryOdds(wallet);
  const empty = mysteryPool(wallet).length === 0;
  return (
    <>
      <Text style={{ fontSize: 56 }}>📦</Text>
      <Text style={styles.toastTitle}>{t('market.box')}</Text>
      <Text style={[styles.boxSub, { textAlign: 'center' }]}>{empty ? t('market.boxEmpty') : t('market.boxSub')}</Text>
      {!empty && (
        <>
          <Text style={[styles.h3, { marginTop: 14 }]}>{t('market.boxOdds')}</Text>
          <View style={styles.odds}>
            {RARITIES.map((r) => (
              <View key={r} style={styles.oddRow}>
                <Text style={[styles.rarity, { color: TIER_COLOR[r], flex: 1 }]}>{t(`garage.tier.${r}` as Key)}</Text>
                <Text style={styles.oddPct}>%{odds[r]}</Text>
              </View>
            ))}
          </View>
          <View style={{ height: 8 }} />
          <Btn label={t('market.boxOpen', { n: num(MYSTERY_PRICE) })} gold onPress={onOpen} />
        </>
      )}
    </>
  );
}

// ---------- Temalar ekranı: 2 sütunlu hareketli kartlar ve filtreler ----------

type ThemeFilter = 'all' | 'coins' | 'gems' | 'tickets' | 'special';

function ThemesView(p: {
  wallet: Wallet;
  onBuy(m: MarketItem, gems?: boolean): void;
  onEquip(id: string): void;
  onIap(key: keyof typeof PRODUCTS): void;
  onOpenShop(): void;
  onOpenGems(): void;
  onOpenChests(): void;
}) {
  const { wallet } = p;
  const [filter, setFilter] = useState<ThemeFilter>('all');
  const { width, tablet } = useLayout();

  const allThemes = useMemo(() => {
    return itemsOf('theme').filter((m) => !m.hidden || ownsItem(wallet, m));
  }, [wallet.owned]);

  const filtered = useMemo(() => {
    switch (filter) {
      case 'coins':
        return allThemes.filter((m) => m.onlyWith === 'coins');
      case 'gems':
        return allThemes.filter((m) => m.onlyWith === 'gems');
      case 'tickets':
        return allThemes.filter((m) => m.onlyWith === 'tickets');
      case 'special':
        return allThemes.filter((m) => m.onlyWith === 'iap');
      default:
        return allThemes;
    }
  }, [allThemes, filter]);

  const cols = tablet ? 3 : 2;
  const cardW = Math.floor((width - 48 - 12 * (cols - 1)) / cols);

  const FILTERS: { id: ThemeFilter; label: string; activeColor: string }[] = [
    { id: 'all', label: t('theme.filter.all'), activeColor: '#1A1D26' },
    { id: 'coins', label: t('theme.filter.coins'), activeColor: '#FF9F1C' },
    { id: 'gems', label: t('theme.filter.gems'), activeColor: '#3A86FF' },
    { id: 'tickets', label: t('theme.filter.tickets'), activeColor: '#2EC4B6' },
    { id: 'special', label: t('theme.filter.special'), activeColor: '#E63946' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.themeRoot}>
      {/* Filtre Hapları */}
      <View style={styles.themeFilterRow}>
        {FILTERS.map((f) => {
          const on = filter === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setFilter(f.id)}
              style={[
                styles.themeFilterPill,
                on
                  ? { backgroundColor: f.activeColor, borderColor: f.activeColor }
                  : { borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' },
              ]}
            >
              <Text
                style={[
                  styles.themeFilterText,
                  on ? { color: '#FFFFFF', fontWeight: '900' } : { color: f.id === 'all' ? '#1A1D26' : f.activeColor },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 2 Sütunlu Kartlar */}
      <View style={styles.themeGrid}>
        {filtered.map((item) => {
          const th = themeFor(item.id);
          const k = keyOf(item.id);
          const owned = ownsItem(wallet, item);
          const equipped = isEquipped(wallet, item);
          const price = THEME_PRICES[item.id] ?? item.price;

          const descKey = `theme.desc.${k}` as Key;
          const descText = t(descKey);

          return (
            <Pressable
              key={item.id}
              onPress={() => {
                playAmbience(item.id, 2);
                track({ name: 'item_preview', item: item.id });
              }}
              style={[
                styles.themeCard,
                { width: cardW },
                equipped && { borderColor: UI.accent, borderWidth: 2 },
              ]}
            >
              {/* Üst Hareketli Önizleme */}
              <View style={[styles.themePreviewContainer, { backgroundColor: th.sky }]}>
                <Decor decor={th.decor} mini />
                {item.isNew && !owned && (
                  <View style={styles.themeNewBadge}>
                    <Text style={styles.themeNewBadgeText}>{t('market.new')}</Text>
                  </View>
                )}
                {item.rarity === 'legend' && (
                  <View style={[styles.themeNewBadge, { backgroundColor: '#B04CFF' }]}>
                    <Text style={styles.themeNewBadgeText}>{t('garage.tier.legend')}</Text>
                  </View>
                )}
              </View>

              {/* Alt Bilgi */}
              <View style={styles.themeCardBody}>
                <View style={styles.themeTitleRow}>
                  <Text style={styles.themeTitle} numberOfLines={1}>
                    {itemName(item)}
                  </Text>
                  {item.onlyWith === 'coins' && (
                    <View style={[styles.currencyBadge, { borderColor: '#FF9F1C' }]}>
                      <Text style={[styles.currencyBadgeText, { color: '#FF9F1C' }]}>{t('theme.badge.coins')}</Text>
                    </View>
                  )}
                  {item.onlyWith === 'gems' && (
                    <View style={[styles.currencyBadge, { borderColor: '#3A86FF' }]}>
                      <Text style={[styles.currencyBadgeText, { color: '#3A86FF' }]}>{t('theme.badge.gems')}</Text>
                    </View>
                  )}
                  {item.onlyWith === 'tickets' && (
                    <View style={[styles.currencyBadge, { borderColor: '#2EC4B6' }]}>
                      <Text style={[styles.currencyBadgeText, { color: '#2EC4B6' }]}>{t('theme.badge.tickets')}</Text>
                    </View>
                  )}
                  {item.onlyWith === 'iap' && (
                    <View style={[styles.currencyBadge, { borderColor: '#E63946' }]}>
                      <Text style={[styles.currencyBadgeText, { color: '#E63946' }]}>{t('theme.badge.special')}</Text>
                    </View>
                  )}
                </View>

                {descText && descText !== descKey ? (
                  <Text style={styles.themeDesc} numberOfLines={1}>
                    {descText}
                  </Text>
                ) : null}

                {/* Eylem Düğmesi */}
                <View style={{ marginTop: 8 }}>
                  {equipped ? (
                    <View style={[styles.themeBtn, { backgroundColor: '#E2E8F0' }]}>
                      <Text style={[styles.themeBtnText, { color: UI.accent }]}>✓ {t('market.using')}</Text>
                    </View>
                  ) : owned ? (
                    <Pressable onPress={() => p.onEquip(item.id)} style={[styles.themeBtn, { backgroundColor: UI.accent }]}>
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF' }]}>{t('market.use')}</Text>
                    </Pressable>
                  ) : item.onlyWith === 'coins' ? (
                    <Pressable
                      onPress={() => {
                        if (wallet.coins < price) p.onOpenShop();
                        else p.onBuy(item);
                      }}
                      style={[styles.themeBtn, { backgroundColor: '#FF9F1C' }]}
                    >
                      <Image source={ICONS.coin} style={{ width: 16, height: 16, marginRight: 5 }} />
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF' }]}>{num(price)}</Text>
                    </Pressable>
                  ) : item.onlyWith === 'gems' ? (
                    <Pressable
                      onPress={() => {
                        if (wallet.gems < price) p.onOpenGems();
                        else p.onBuy(item, true);
                      }}
                      style={[styles.themeBtn, { backgroundColor: '#3A86FF' }]}
                    >
                      <Image source={ICONS.gem} style={{ width: 16, height: 16, marginRight: 5 }} />
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF' }]}>{num(price)}</Text>
                    </Pressable>
                  ) : item.onlyWith === 'tickets' ? (
                    <Pressable
                      onPress={() => {
                        if ((wallet.tickets ?? 0) < price) p.onOpenChests();
                        else p.onBuy(item);
                      }}
                      style={[styles.themeBtn, { backgroundColor: '#2EC4B6' }]}
                    >
                      <Image source={ICONS.ticket} style={{ width: 16, height: 16, marginRight: 5 }} />
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF' }]}>{num(price)}</Text>
                    </Pressable>
                  ) : item.onlyWith === 'iap' ? (
                    <Pressable
                      onPress={() => p.onIap('themeLunapark')}
                      style={[styles.themeBtn, { backgroundColor: '#E63946' }]}
                    >
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF', fontWeight: '900' }]}>
                        {storePriceFor(PRODUCTS.themeLunapark.id, PRODUCTS.themeLunapark.usd)}
                      </Text>
                    </Pressable>
                  ) : item.free ? (
                    <Pressable onPress={() => p.onEquip(item.id)} style={[styles.themeBtn, { backgroundColor: UI.accent }]}>
                      <Text style={[styles.themeBtnText, { color: '#FFFFFF' }]}>{t('market.use')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Alt Bilgi Kartı */}
      <View style={styles.themeFooterCard}>
        <Text style={styles.themeFooterText}>{t('theme.footer')}</Text>
      </View>
    </ScrollView>
  );
}

// ---------- Kategori ekranı: önizleme + ızgara ----------

function CategoryView(p: { kind: ItemKind; wallet: Wallet; today: string; onBuy(m: MarketItem, gems?: boolean): void; onEquip(id: string): void }) {
  const { kind, wallet, today } = p;
  const items = itemsOf(kind).filter((m) => !m.hidden || ownsItem(wallet, m));
  const { width, tablet } = useLayout();
  const startId = items.find((m) => isEquipped(wallet, m))?.id ?? items.find((m) => !ownsItem(wallet, m))?.id ?? items[0].id;
  const [sel, setSel] = useState(startId);
  const item = items.find((m) => m.id === sel) ?? items[0];
  const cols = tablet ? 4 : 3;
  const tile = Math.floor((width - 24 * 2 - 10 * (cols - 1)) / cols);

  if (kind === 'booster') return <BoosterList wallet={wallet} today={today} onBuy={p.onBuy} />;

  const owned = ownsItem(wallet, item);
  const equipped = isEquipped(wallet, item);
  const price = priceFor(wallet, item, today);
  const affordable = wallet.coins >= price;

  return (
    <ScrollView contentContainerStyle={styles.catRoot}>
      <View style={styles.previewBox}>
        <View style={styles.rowHead}>
          <Text style={styles.previewLabel}>{t('market.preview')}</Text>
          {kind === 'car' && <Text style={styles.previewLabel}>{t('market.colorNote')}</Text>}
        </View>
        <BigPreview item={item} width={width - 48 - 28} />
        <View style={styles.previewFoot}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rarity, { color: TIER_COLOR[item.rarity] }]}>{t(`garage.tier.${item.rarity}` as Key)}</Text>
            <Text style={styles.previewName}>{itemName(item)}</Text>
          </View>
          {equipped ? (
            <Text style={styles.using}>✓ {t('market.using')}</Text>
          ) : owned ? (
            kind === 'garage' ? (
              <Text style={styles.using}>✓ {t('market.owned')}</Text>
            ) : (
              <Pressable onPress={() => p.onEquip(item.id)} style={[styles.actBtn, { backgroundColor: UI.accent }]}>
                <Text style={styles.actText}>{t('market.use')}</Text>
              </Pressable>
            )
          ) : (
            <View style={{ gap: 6, alignItems: 'flex-end' }}>
              <Pressable onPress={() => p.onBuy(item)} style={[styles.actBtn, !affordable && { backgroundColor: UI.panelHi }]}>
                {price !== item.price && <Text style={styles.oldPriceSmall}>{num(item.price)}</Text>}
                <Text style={[styles.actText, !affordable && { color: UI.dim }]}>● {num(price)}</Text>
              </Pressable>
              {gemPriceFor(item) !== null && (
                <Pressable onPress={() => p.onBuy(item, true)}>
                  <PriceTag cost={{ gems: gemPriceFor(item)! }} dim={wallet.gems < gemPriceFor(item)!} />
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>

      <View style={styles.grid}>
        {items.map((m) => {
          const o = ownsItem(wallet, m);
          const eq = isEquipped(wallet, m);
          const pr = priceFor(wallet, m, today);
          const on = m.id === sel;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                setSel(m.id);
                track({ name: 'item_preview', item: m.id });
              }}
              style={[
                styles.tile,
                { width: tile, borderColor: on ? UI.text : m.rarity === 'common' ? 'transparent' : TIER_COLOR[m.rarity] },
              ]}
            >
              {m.isNew && !o && <Text style={styles.newBadge}>{t('market.new')}</Text>}
              {pr !== m.price && !o && <Text style={styles.dealBadge}>%</Text>}
              <View style={{ height: tile * 0.52, justifyContent: 'center' }}>
                <ItemThumb item={m} size={tile / 110} />
              </View>
              <Text style={styles.tileName} numberOfLines={1}>
                {itemName(m)}
              </Text>
              <Text style={[styles.tilePrice, (o || eq) && { color: UI.accent }]}>
                {eq ? `✓ ${t('market.using')}` : o ? `✓ ${t('market.owned')}` : `● ${num(pr)}`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function BoosterList({ wallet, today, onBuy }: { wallet: Wallet; today: string; onBuy(m: MarketItem): void }) {
  return (
    <ScrollView contentContainerStyle={styles.catRoot}>
      <Text style={styles.h3}>{t('market.inventory')}</Text>
      <View style={styles.inventory}>
        {BOOSTERS.map((k) => (
          <View key={k} style={styles.invItem}>
            <Text style={styles.invIcon}>{BOOSTER_ICON[k]}</Text>
            <Text style={styles.invCount}>{wallet.boosters[k]}</Text>
            <Text style={styles.invName}>{boosterName(k)}</Text>
          </View>
        ))}
      </View>
      {itemsOf('booster').map((m) => {
        const price = priceFor(wallet, m, today);
        const affordable = wallet.coins >= price;
        return (
          <View key={m.id} style={[styles.row, m.best && { borderColor: UI.gold }]}>
            {m.best && <Text style={styles.bestBadge}>{t('market.best')}</Text>}
            <Text style={styles.rowIcon}>{m.booster ? BOOSTER_ICON[m.booster.kind] : m.best ? '💎' : '🎁'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName}>{itemName(m)}</Text>
              {itemDesc(m) && <Text style={styles.rowDesc}>{itemDesc(m)}</Text>}
            </View>
            <Pressable onPress={() => onBuy(m)} style={[styles.actBtn, !affordable && { backgroundColor: UI.panelHi }]}>
              {price !== m.price && <Text style={styles.oldPriceSmall}>{num(m.price)}</Text>}
              <Text style={[styles.actText, !affordable && { color: UI.dim }]}>● {num(price)}</Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const fakeVehicle = (kind: 'car' | 'bus' | 'truck', color: number) => ({ id: 0, kind, color, x: 0, y: 0, dir: 'right' as const });

/** Izgara ve fırsat kartındaki küçük görsel */
function ItemThumb({ item, size }: { item: MarketItem; size: number }) {
  const k = keyOf(item.id);
  switch (item.kind) {
    case 'car':
      return <VehicleView v={{ kind: 'car', color: PREVIEW_COLORS[(k.length + 1) % 4], dir: 'right' }} length={70 * size} thickness={35 * size} style={k} />;
    case 'garage':
      return <CarArt model={carByKey(k)} width={92 * size} />;
    case 'theme': {
      const th = themeFor(item.id);
      return (
        <View style={[styles.miniRail, { width: 76 * size, height: 50 * size, backgroundColor: th.rail, borderColor: th.railEdge }]}>
          <View style={[styles.miniBoard, { backgroundColor: th.board }]}>
            {[0, 2, 3, 5].map((c) => (
              <View key={c} style={{ width: 14 * size, height: 7 * size, borderRadius: 2, backgroundColor: COLORS[c] }} />
            ))}
          </View>
        </View>
      );
    }
    case 'stop': {
      const st = stopFor(item.id);
      return (
        <View style={[styles.miniRail, { width: 76 * size, height: 50 * size, padding: 0, overflow: 'hidden', backgroundColor: st.floor, borderColor: st.railEdge, alignItems: 'center' }]}>
          <StopRoof roof={st.roof} />
          <Text style={{ fontSize: 20 * size }}>{st.sign}</Text>
        </View>
      );
    }
    case 'rider':
      return (
        <SkinCtx.Provider value={{ car: 'klasik', rider: riderFor(item.id), colorBlind: false }}>
          <PersonView color={PREVIEW_COLORS[k.length % 4]} size={46 * size} front />
        </SkinCtx.Provider>
      );
    case 'fx':
      if (k === 'balon') {
        return (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', height: 46 * size, overflow: 'hidden' }}>
            {[0, 5, 2].map((c, i) => (
              <View key={c} style={{ marginTop: i === 1 ? 0 : 7 * size, marginHorizontal: -2 }}>
                <BalloonShape color={COLORS[c]} w={22 * size} />
              </View>
            ))}
          </View>
        );
      }
      return <Text style={{ fontSize: 34 * size }}>{ITEM_ICON[item.id] ?? '✨'}</Text>;
    default:
      return <Text style={{ fontSize: 30 * size }}>{item.booster ? BOOSTER_ICON[item.booster.kind] : '🎁'}</Text>;
  }
}

/** Üstteki büyük önizleme: ürünün oyunda nasıl görüneceği */
function BigPreview({ item, width }: { item: MarketItem; width: number }) {
  const k = keyOf(item.id);
  const h = 130;
  switch (item.kind) {
    case 'car':
      return (
        <SkinCtx.Provider value={{ car: carStyleFor(item.id), rider: 'klasik', colorBlind: false }}>
          <View style={[styles.previewArea, { height: h }]}>
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {PREVIEW_COLORS.slice(0, 2).map((c) => (
                  <VehicleView key={c} v={{ kind: 'car', color: c, dir: 'right' }} length={72} thickness={36} />
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <VehicleView v={{ kind: 'bus', color: PREVIEW_COLORS[2], dir: 'right' }} length={96} thickness={32} />
                <VehicleView v={{ kind: 'car', color: PREVIEW_COLORS[3], dir: 'right' }} length={56} thickness={28} />
              </View>
            </View>
            <DockVehicle p={{ v: fakeVehicle('car', 7), filled: 3, at: 0 }} length={96} still />
          </View>
        </SkinCtx.Provider>
      );
    case 'rider':
      return (
        <SkinCtx.Provider value={{ car: 'klasik', rider: riderFor(item.id), colorBlind: false }}>
          <View style={[styles.previewArea, { height: h }]}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              {PREVIEW_COLORS.map((c, i) => (
                <PersonView key={c} color={c} size={i === 0 ? 62 : 48} front={i === 0} />
              ))}
            </View>
            <DockVehicle p={{ v: fakeVehicle('car', 5), filled: 4, at: 0 }} length={100} still />
          </View>
        </SkinCtx.Provider>
      );
    case 'theme': {
      const th = themeFor(item.id);
      return (
        <View style={[styles.previewArea, { height: h, backgroundColor: th.bg, borderRadius: 14 }]}>
          <View style={{ flex: 1, height: h - 20, borderRadius: 12, borderWidth: 3, borderColor: th.railEdge, backgroundColor: th.rail, padding: 8 }}>
            <View style={{ flex: 1, backgroundColor: th.board, borderRadius: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, alignContent: 'center' }}>
              {[0, 2, 3, 5, 6, 1, 4].map((c, i) => (
                <VehicleView key={c} v={{ kind: i % 3 === 1 ? 'bus' : 'car', color: c, dir: 'right' }} length={i % 3 === 1 ? 66 : 44} thickness={22} />
              ))}
            </View>
          </View>
        </View>
      );
    }
    case 'stop': {
      const st = stopFor(item.id);
      return (
        <View style={[styles.previewArea, { height: h, flexDirection: 'column', justifyContent: 'center' }]}>
          <View style={{ width: '100%', borderRadius: 16, borderWidth: 2, overflow: 'hidden', backgroundColor: st.rail, borderColor: st.railEdge, paddingHorizontal: 12, paddingBottom: 10 }}>
            <StopRoof roof={st.roof} bleed={12} />
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginHorizontal: -12, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4, backgroundColor: st.floor }}>
              <Text style={{ fontSize: 30 }}>{st.sign}</Text>
              {PREVIEW_COLORS.map((c, i) => (
                <PersonView key={c} color={c} size={i === 0 ? 46 : 36} front={i === 0} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              {[0, 1, 2, 3].map((i) => (
                <View key={i} style={{ flex: 1, height: 26, borderRadius: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: st.railEdge, opacity: 0.9 }} />
              ))}
            </View>
          </View>
        </View>
      );
    }
    case 'fx':
      return (
        <View style={[styles.previewArea, { height: h, overflow: 'hidden', backgroundColor: UI.bg, borderRadius: 14, justifyContent: 'center' }]}>
          <Text style={{ color: UI.gold, fontSize: 34, fontWeight: '900' }}>★ ★ ★</Text>
          <WinFx key={item.id} kind={k} width={width} height={h} />
        </View>
      );
    case 'garage':
      return (
        <View style={[styles.previewArea, { height: h + 20, justifyContent: 'center' }]}>
          <CarArt model={carByKey(k)} width={Math.min(300, width)} />
        </View>
      );
    default:
      return null;
  }
}

export const RARITY_ORDER: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legend: 3 };

const styles = StyleSheet.create({
  bigCards: { gap: 10 },
  bigCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: UI.panel, borderRadius: 18, padding: 12, borderWidth: 2 },
  bigTitle: { color: UI.text, fontSize: 18, fontWeight: '900' },
  bigSub: { color: UI.dim, fontSize: 13, fontWeight: '700' },
  redDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: UI.danger },
  home: { paddingHorizontal: 24, paddingBottom: 28, gap: 12 },
  back: { paddingHorizontal: 24, paddingTop: 10 },
  backText: { color: UI.accent, fontSize: 16, fontWeight: '800' },
  h2: { color: UI.text, fontSize: 20, fontWeight: '900', marginTop: 6 },
  h3: { color: UI.dim, fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timer: { color: UI.gold, fontSize: 15, fontWeight: '800', marginTop: 6, fontVariant: ['tabular-nums'] },

  gift: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: UI.gold, borderRadius: 20, padding: 14 },
  giftDone: { backgroundColor: UI.panel },
  giftTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  giftSub: { color: '#3B2A10', fontSize: 14, fontWeight: '700', marginTop: 2 },
  giftBtn: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 10 },
  giftBtnText: { color: UI.gold, fontSize: 17, fontWeight: '900' },

  deals: { flexDirection: 'row', gap: 10 },
  deal: { flex: 1, backgroundColor: UI.panel, borderRadius: 16, borderWidth: 2, alignItems: 'center', padding: 8, paddingTop: 14 },
  pct: { position: 'absolute', top: -10, right: -4, backgroundColor: UI.danger, color: '#fff', fontWeight: '900', fontSize: 13, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  dealCat: { color: UI.dim, fontSize: 11, fontWeight: '800', marginTop: 4 },
  dealName: { color: UI.text, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  oldPrice: { color: UI.dim, fontSize: 12, textDecorationLine: 'line-through', marginTop: 2 },
  dealPrice: { color: UI.gold, fontSize: 17, fontWeight: '900' },

  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cat: { backgroundColor: UI.panel, borderRadius: 16, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  catIcon: { fontSize: 32 },
  catName: { color: UI.text, fontSize: 14, fontWeight: '800', marginTop: 6 },
  catCount: { color: UI.dim, fontSize: 13, fontWeight: '700', marginTop: 2 },
  newBadge: { position: 'absolute', top: 6, left: 6, backgroundColor: UI.accent, color: '#FFFFFF', fontSize: 10, fontWeight: '900', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden', zIndex: 2 },
  dealBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: UI.danger, color: '#fff', fontSize: 11, fontWeight: '900', paddingHorizontal: 6, borderRadius: 6, overflow: 'hidden', zIndex: 2 },

  box: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: UI.gold, padding: 14, marginTop: 4 },
  boxTitle: { color: UI.text, fontSize: 17, fontWeight: '900' },
  boxSub: { color: UI.dim, fontSize: 13, marginTop: 2 },
  priceTag: { backgroundColor: UI.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  priceTagText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  odds: { alignSelf: 'stretch', backgroundColor: UI.bg2, borderRadius: 14, padding: 12, gap: 6, marginTop: 6 },
  oddRow: { flexDirection: 'row', alignItems: 'center' },
  oddPct: { color: UI.text, fontSize: 15, fontWeight: '800' },

  giftDot: { position: 'absolute', top: -4, right: -4, width: 12, height: 12, borderRadius: 6, backgroundColor: UI.danger, borderWidth: 2, borderColor: '#FFFFFF' },
  toastTitle: { color: UI.text, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  toastItem: { color: UI.text, fontSize: 20, fontWeight: '800' },
  rarity: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },

  catRoot: { paddingHorizontal: 24, paddingBottom: 28, gap: 12 },
  previewBox: { backgroundColor: UI.panel, borderRadius: 20, padding: 14, gap: 8 },
  previewLabel: { color: UI.dim, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  previewArea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 10 },
  previewFoot: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewName: { color: UI.text, fontSize: 18, fontWeight: '900' },
  using: { color: UI.accent, fontSize: 15, fontWeight: '900' },
  actBtn: { backgroundColor: UI.gold, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', minWidth: 96 },
  actText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  oldPriceSmall: { color: 'rgba(31,42,68,0.6)', fontSize: 11, textDecorationLine: 'line-through', fontWeight: '700' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { backgroundColor: UI.panel, borderRadius: 16, borderWidth: 2, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 },
  tileName: { color: UI.text, fontSize: 13, fontWeight: '800', marginTop: 4 },
  tilePrice: { color: UI.gold, fontSize: 13, fontWeight: '900', marginTop: 2 },

  inventory: { flexDirection: 'row', backgroundColor: UI.panel, borderRadius: 16, padding: 12 },
  invItem: { flex: 1, alignItems: 'center' },
  invIcon: { fontSize: 20, color: UI.text },
  invCount: { color: UI.gold, fontSize: 20, fontWeight: '900' },
  invName: { color: UI.dim, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: UI.panel, borderRadius: 16, padding: 14, borderWidth: 2, borderColor: 'transparent' },
  bestBadge: { position: 'absolute', top: -9, left: 14, backgroundColor: UI.gold, color: '#FFFFFF', fontSize: 10, fontWeight: '900', paddingHorizontal: 7, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' },
  rowIcon: { fontSize: 28, color: UI.text, width: 36, textAlign: 'center' },
  rowName: { color: UI.text, fontSize: 18, fontWeight: '800' },
  rowDesc: { color: UI.dim, fontSize: 12, marginTop: 2 },

  miniRail: { borderRadius: 10, borderWidth: 2, padding: 6 },
  miniBoard: { flex: 1, borderRadius: 4, flexDirection: 'row', flexWrap: 'wrap', gap: 3, padding: 4 },

  themeRoot: { paddingHorizontal: 24, paddingBottom: 32, gap: 14 },
  themeFilterRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 4 },
  themeFilterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1.5 },
  themeFilterText: { fontSize: 13, fontWeight: '700' },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  themeCard: { backgroundColor: '#FFFFFF', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  themePreviewContainer: { height: 96, position: 'relative', overflow: 'hidden' },
  themeNewBadge: { position: 'absolute', top: 6, left: 6, backgroundColor: UI.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, zIndex: 3 },
  themeNewBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  themeCardBody: { padding: 10 },
  themeTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  themeTitle: { fontSize: 14, fontWeight: '900', color: UI.text, flex: 1 },
  currencyBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 4, paddingVertical: 1 },
  currencyBadgeText: { fontSize: 8, fontWeight: '900' },
  themeDesc: { fontSize: 10.5, color: UI.dim, fontWeight: '600', marginTop: 2 },
  themeBtn: { height: 34, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  themeBtnText: { fontSize: 13, fontWeight: '800' },
  themeFooterCard: { backgroundColor: '#F1F5F9', borderRadius: 16, padding: 14, marginTop: 8 },
  themeFooterText: { color: UI.dim, fontSize: 12, lineHeight: 18, fontWeight: '600' },
});
