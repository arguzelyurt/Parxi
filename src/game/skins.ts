// Marketteki kozmetiklerin görünümü. Kimlikler core/market.ts ile aynı.

import { UI } from './palette';

export type DecorKind = 'clouds' | 'waves' | 'petals' | 'snow' | 'neon' | 'leaves' | 'funfair';

export interface Theme {
  sky: string;
  ground: string;
  /** Otopark tahtası (her zaman açık ve okunaklı) */
  board: string;
  boardLine: string;
  lane: string;
  stop: string;
  queue: string;
  panel: string;
  /** Hareketli süs türü */
  decor: DecorKind;
  /** Ortam sesi anahtarı */
  ambience: string;
  /** Kutlama efekti türü */
  celebrate: string;
  /** Geriye dönük uyumluluk */
  bg: string;
  rail: string;
  railEdge: string;
}

export const THEMES: Record<string, Theme> = {
  // Yeni Temalar (Göz yormayan pastel tonlar)
  'theme:gokyuzu': {
    sky: '#EBF5FB',
    ground: '#CBEAD2',
    board: '#DDE5EE',
    boardLine: '#B0BEC5',
    lane: '#EBF1F6',
    stop: '#4A90E2',
    queue: '#FFF8E7',
    panel: '#FFFFFF',
    decor: 'clouds',
    ambience: 'sky',
    celebrate: 'confetti',
    bg: '#EBF5FB',
    rail: '#DDE5EE',
    railEdge: '#4A90E2',
  },
  'theme:bahar': {
    sky: '#FDF1F6',
    ground: '#D5EFCE',
    board: '#E5EAF0',
    boardLine: '#CBD5E1',
    lane: '#FFF5F9',
    stop: '#E87EA1',
    queue: '#FFF8E7',
    panel: '#FFFFFF',
    decor: 'petals',
    ambience: 'spring',
    celebrate: 'confetti',
    bg: '#FDF1F6',
    rail: '#E5EAF0',
    railEdge: '#E87EA1',
  },
  'theme:sahil': {
    sky: '#E3F4FC',
    ground: '#FAF0D1',
    board: '#E2E9F0',
    boardLine: '#B0BEC5',
    lane: '#EFF8FC',
    stop: '#38B2AC',
    queue: '#FFF8E7',
    panel: '#FFFFFF',
    decor: 'waves',
    ambience: 'beach',
    celebrate: 'confetti',
    bg: '#E3F4FC',
    rail: '#E2E9F0',
    railEdge: '#38B2AC',
  },
  'theme:kar': {
    sky: '#EDF3FA',
    ground: '#F7FAFD',
    board: '#DDE5EE',
    boardLine: '#B0BEC5',
    lane: '#F1F5F9',
    stop: '#5B9BD5',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'snow',
    ambience: 'snow',
    celebrate: 'yildiz',
    bg: '#EDF3FA',
    rail: '#DDE5EE',
    railEdge: '#5B9BD5',
  },
  'theme:neon': {
    sky: '#362F5C',
    ground: '#473D75',
    board: '#E2E6F3',
    boardLine: '#9F7AEA',
    lane: '#3D3466',
    stop: '#5CE1E6',
    queue: '#473D75',
    panel: '#473D75',
    decor: 'neon',
    ambience: 'neon',
    celebrate: 'havai',
    bg: '#362F5C',
    rail: '#E2E6F3',
    railEdge: '#5CE1E6',
  },
  'theme:orman': {
    sky: '#E6F5EC',
    ground: '#BFE4C8',
    board: '#DDE5EC',
    boardLine: '#94A3B8',
    lane: '#EEF8F1',
    stop: '#489F68',
    queue: '#FFF8E7',
    panel: '#FFFFFF',
    decor: 'leaves',
    ambience: 'forest',
    celebrate: 'balon',
    bg: '#E6F5EC',
    rail: '#DDE5EC',
    railEdge: '#489F68',
  },
  'theme:lunapark': {
    sky: '#FFF0E5',
    ground: '#FFE0EC',
    board: '#E7E9F2',
    boardLine: '#B794F4',
    lane: '#FFF7F9',
    stop: '#ED64A6',
    queue: '#FFF8E7',
    panel: '#FFFFFF',
    decor: 'funfair',
    ambience: 'funfair',
    celebrate: 'havai',
    bg: '#FFF0E5',
    rail: '#E7E9F2',
    railEdge: '#ED64A6',
  },

  // Eski Temalar (Açık palet ve en yakın görünüme eşlenmiş)
  'theme:gece': {
    sky: '#DFF3FF',
    ground: '#BDEBC8',
    board: '#CBD5E1',
    boardLine: '#94A3B8',
    lane: '#E2E8F0',
    stop: '#3A86FF',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'clouds',
    ambience: 'sky',
    celebrate: 'confetti',
    bg: '#DFF3FF',
    rail: '#CBD5E1',
    railEdge: '#3A86FF',
  },
  'theme:okyanus': {
    sky: '#CFF1FF',
    ground: '#FBE7B5',
    board: '#DCE4EE',
    boardLine: '#94A3B8',
    lane: '#EBF8FF',
    stop: '#00B4D8',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'waves',
    ambience: 'beach',
    celebrate: 'confetti',
    bg: '#CFF1FF',
    rail: '#DCE4EE',
    railEdge: '#00B4D8',
  },
  'theme:gunbatimi': {
    sky: '#FFE8D6',
    ground: '#FFD6BA',
    board: '#E2E8F0',
    boardLine: '#CBD5E1',
    lane: '#FFF0F5',
    stop: '#FF69B4',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'petals',
    ambience: 'spring',
    celebrate: 'confetti',
    bg: '#FFE8D6',
    rail: '#E2E8F0',
    railEdge: '#FF69B4',
  },
  'theme:col': {
    sky: '#CFF1FF',
    ground: '#FBE7B5',
    board: '#DCE4EE',
    boardLine: '#94A3B8',
    lane: '#EBF8FF',
    stop: '#00B4D8',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'waves',
    ambience: 'beach',
    celebrate: 'confetti',
    bg: '#CFF1FF',
    rail: '#DCE4EE',
    railEdge: '#00B4D8',
  },
  'theme:uzay': {
    sky: '#2B2350',
    ground: '#3B2F6B',
    board: '#D9DEF0',
    boardLine: '#8B5CF6',
    lane: '#2D1B4E',
    stop: '#3DF5FF',
    queue: '#3B2F6B',
    panel: '#3B2F6B',
    decor: 'neon',
    ambience: 'neon',
    celebrate: 'havai',
    bg: '#2B2350',
    rail: '#D9DEF0',
    railEdge: '#3DF5FF',
  },
  'theme:sehir': {
    sky: '#DFF3FF',
    ground: '#BDEBC8',
    board: '#CBD5E1',
    boardLine: '#94A3B8',
    lane: '#E2E8F0',
    stop: '#3A86FF',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'clouds',
    ambience: 'sky',
    celebrate: 'confetti',
    bg: '#DFF3FF',
    rail: '#CBD5E1',
    railEdge: '#3A86FF',
  },
};

export const themeFor = (id: string): Theme => THEMES[id] ?? THEMES['theme:gokyuzu'];

/** Araç stili/kaplaması: assets/vehicles/{tür}-{stil}-{renk}.png */
export type CarStyle = string;
export const carStyleFor = (id: string): CarStyle => id.split(':')[1] || 'klasik';

/** Yolcu görünümü: 'klasik' | 'sapka' | 'korsan' | 'kedi' | 'kopek' | 'robot' | 'astronot' | 'uzayli' */
export type RiderSkin = string;
export const riderFor = (id: string): RiderSkin => id.split(':')[1] || 'klasik';

/**
 * Durak görünümü: tente, çerçeve ve açık zemin. Zeminler bilerek hep açık renk:
 * yolcular (8 oyun rengi) satın alınan her durakta net görünmeli (core/skins.test.ts).
 */
export interface StopSkin {
  sign: string;
  /** Tente görseli: assets/stops/<roof>.png */
  roof: 'klasik' | 'tramvay' | 'kumsal' | 'kis' | 'havalimani';
  /** Kartın zemini (araç yerleri) */
  rail: string;
  /** Yolcu sırasının zemini */
  floor: string;
  /** Çerçeve rengi */
  railEdge: string;
}

export const STOPS: Record<string, StopSkin> = {
  'stop:klasik': { sign: '🚏', roof: 'klasik', rail: '#FFFFFF', floor: '#F4F1EA', railEdge: '#C9DCFF' },
  'stop:tramvay': { sign: '🚋', roof: 'tramvay', rail: '#FFF9EC', floor: '#F8EFD9', railEdge: '#C9A227' },
  'stop:kumsal': { sign: '🏖️', roof: 'kumsal', rail: '#FFF8EA', floor: '#FCEBC4', railEdge: '#E9BC6B' },
  'stop:kis': { sign: '⛄', roof: 'kis', rail: '#F4FAFF', floor: '#E4F2FD', railEdge: '#9CCBEE' },
  'stop:havalimani': { sign: '✈️', roof: 'havalimani', rail: '#F5F7FB', floor: '#E9EDF5', railEdge: '#F2C94C' },
};

export const stopFor = (id: string): StopSkin => STOPS[id] ?? STOPS['stop:klasik'];

/** Kutlama efekti: 'sade' | 'konfeti' | 'balon' | 'yildiz' | 'havai' */
export const fxFor = (id: string): string => id.split(':')[1] || 'sade';
