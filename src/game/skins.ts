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
  // Yeni Temalar
  'theme:gokyuzu': {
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
  'theme:bahar': {
    sky: '#FDEBF3',
    ground: '#CDEFC0',
    board: '#E2E8F0',
    boardLine: '#CBD5E1',
    lane: '#FFF0F5',
    stop: '#FF69B4',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'petals',
    ambience: 'spring',
    celebrate: 'confetti',
    bg: '#FDEBF3',
    rail: '#E2E8F0',
    railEdge: '#FF69B4',
  },
  'theme:sahil': {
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
  'theme:kar': {
    sky: '#E6F0FA',
    ground: '#F7FAFD',
    board: '#D5DEE9',
    boardLine: '#94A3B8',
    lane: '#EDF2F7',
    stop: '#4A90E2',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'snow',
    ambience: 'snow',
    celebrate: 'yildiz',
    bg: '#E6F0FA',
    rail: '#D5DEE9',
    railEdge: '#4A90E2',
  },
  'theme:neon': {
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
  'theme:orman': {
    sky: '#DDF5E6',
    ground: '#A9DDB6',
    board: '#D3DDE6',
    boardLine: '#64748B',
    lane: '#E8F5E9',
    stop: '#2E7D32',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'leaves',
    ambience: 'forest',
    celebrate: 'balon',
    bg: '#DDF5E6',
    rail: '#D3DDE6',
    railEdge: '#2E7D32',
  },
  'theme:lunapark': {
    sky: '#FFE9D6',
    ground: '#FFD0E2',
    board: '#E5E7F0',
    boardLine: '#A855F7',
    lane: '#FFF5F5',
    stop: '#FF3366',
    queue: '#FFFFFF',
    panel: '#FFFFFF',
    decor: 'funfair',
    ambience: 'funfair',
    celebrate: 'havai',
    bg: '#FFE9D6',
    rail: '#E5E7F0',
    railEdge: '#FF3366',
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

/** Durak görünümü: zemini ve tabelası. null alanlar temadan gelir. */
export interface StopSkin {
  sign: string;
  rail?: string;
  railEdge?: string;
  /** Durağın üstünde ince süs bandı */
  band?: string[];
}

export const STOPS: Record<string, StopSkin> = {
  'stop:klasik': { sign: '🚏' },
  'stop:tramvay': { sign: '🚋', rail: '#2E2A26', railEdge: '#C9A227', band: ['#8A8F99', '#3B3F47'] },
  'stop:kumsal': { sign: '🏖️', rail: '#4F3E2A', railEdge: '#F2D29B', band: ['#F2D29B', '#56CCF2'] },
  'stop:kis': { sign: '⛄', rail: '#25415A', railEdge: '#E6F4FF', band: ['#FFFFFF', '#CFE8FF'] },
  'stop:havalimani': { sign: '✈️', rail: '#252A35', railEdge: '#F2C94C', band: ['#F2C94C', '#1A1D26'] },
};

export const stopFor = (id: string): StopSkin => STOPS[id] ?? STOPS['stop:klasik'];

/** Kutlama efekti: 'sade' | 'konfeti' | 'balon' | 'yildiz' | 'havai' */
export const fxFor = (id: string): string => id.split(':')[1] || 'sade';
