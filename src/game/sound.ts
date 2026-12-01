// Parxi - Ses Yöneticisi (sound.ts)
// expo-audio tabanlı, düşük gecikmeli ses havuzu (3 oynatıcı / ses).
// Web ve test ortamlarında sessizce çalışır, hata fırlatmaz.

import { Platform } from 'react-native';

export type SoundEvent =
  | 'tap'
  | 'slide'
  | 'board'
  | 'full'
  | 'combo'
  | 'stuck'
  | 'win'
  | 'coin';

export interface PlayOpts {
  note?: number;
  volume?: number;
}

const SOUND_ASSETS: Record<string, number> = {
  tap: require('../../assets/sounds/sky/tap.wav'),
  slide: require('../../assets/sounds/sky/slide.wav'),
  board_0: require('../../assets/sounds/sky/board_0.wav'),
  board_1: require('../../assets/sounds/sky/board_1.wav'),
  board_2: require('../../assets/sounds/sky/board_2.wav'),
  board_3: require('../../assets/sounds/sky/board_3.wav'),
  board_4: require('../../assets/sounds/sky/board_4.wav'),
  board_5: require('../../assets/sounds/sky/board_5.wav'),
  full: require('../../assets/sounds/sky/full.wav'),
  combo: require('../../assets/sounds/sky/combo.wav'),
  stuck: require('../../assets/sounds/sky/stuck.wav'),
  win: require('../../assets/sounds/sky/win.wav'),
  coin: require('../../assets/sounds/sky/coin.wav'),
  ambience_sky: require('../../assets/sounds/sky/ambience.wav'),
  ambience_spring: require('../../assets/sounds/spring/ambience.wav'),
  ambience_beach: require('../../assets/sounds/beach/ambience.wav'),
  ambience_snow: require('../../assets/sounds/snow/ambience.wav'),
  ambience_neon: require('../../assets/sounds/neon/ambience.wav'),
  ambience_forest: require('../../assets/sounds/forest/ambience.wav'),
  ambience_funfair: require('../../assets/sounds/funfair/ambience.wav'),
};

type AudioPlayerInstance = {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => Promise<void>;
  volume: number;
  loop?: boolean;
  playing: boolean;
};

const POOL_SIZE = 4;
const pools = new Map<string, AudioPlayerInstance[]>();
const poolIndices = new Map<string, number>();

let enabled = true;
let ambienceEnabled = true;
let isPreloaded = false;
let preloadPromise: Promise<void> | null = null;
let currentAmbiencePlayer: AudioPlayerInstance | null = null;
let ambienceTimeout: any = null;

export async function preload(): Promise<void> {
  if (isPreloaded) return;
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    try {
      // Dynamic import to avoid breaking test environments without native modules
      const { createAudioPlayer, setAudioModeAsync } = await import('expo-audio');

      // iOS sessiz anahtarına uyar, arkadaki müziği kesmez
      await setAudioModeAsync({
        playsInSilentMode: false,
        interruptionMode: 'mixWithOthers',
      }).catch(() => {});

      for (const [key, asset] of Object.entries(SOUND_ASSETS)) {
        const list: AudioPlayerInstance[] = [];
        for (let i = 0; i < POOL_SIZE; i++) {
          try {
            const player = createAudioPlayer(asset) as AudioPlayerInstance;
            list.push(player);
          } catch {}
        }
        if (list.length > 0) {
          pools.set(key, list);
          poolIndices.set(key, 0);
        }
      }
      isPreloaded = true;
    } catch {
      // Test veya desteklenmeyen ortamlarda sessizce geç
    } finally {
      preloadPromise = null;
    }
  })();

  return preloadPromise;
}

export function setEnabled(val: boolean): void {
  enabled = val;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setAmbienceEnabled(val: boolean): void {
  ambienceEnabled = val;
  if (!val) {
    stopAmbience();
  }
}

export function isAmbienceEnabled(): boolean {
  return ambienceEnabled;
}

export function stopAmbience(): void {
  if (ambienceTimeout) {
    clearTimeout(ambienceTimeout);
    ambienceTimeout = null;
  }
  if (currentAmbiencePlayer) {
    try {
      currentAmbiencePlayer.pause();
    } catch {}
    currentAmbiencePlayer = null;
  }
}

export function playAmbience(themeKey: string, durationSec?: number): void {
  if (!ambienceEnabled || !enabled) return;
  const rawKey = themeKey.startsWith('theme:') ? themeKey.replace('theme:', '') : themeKey;
  const key = `ambience_${rawKey}`;
  const list = pools.get(key) ?? pools.get('ambience_sky');
  if (!list || list.length === 0) {
    if (!isPreloaded) {
      preload().then(() => playAmbience(themeKey, durationSec)).catch(() => {});
    }
    return;
  }

  stopAmbience();

  const player = list[0];
  try {
    player.volume = 0.35;
    player.loop = true;
    player.seekTo(0).then(() => player.play()).catch(() => player.play());
    currentAmbiencePlayer = player;

    if (typeof durationSec === 'number' && durationSec > 0) {
      ambienceTimeout = setTimeout(() => {
        stopAmbience();
      }, durationSec * 1000);
    }
  } catch {}
}

export function play(event: SoundEvent, opts?: PlayOpts): void {
  if (!enabled) return;

  const key = event === 'board' ? `board_${Math.abs(opts?.note ?? 0) % 6}` : event;

  try {
    const list = pools.get(key);
    if (!list || list.length === 0) {
      // Henüz preload edilmediyse ilk çağrıda başlatmayı dene
      if (!isPreloaded) {
        preload().then(() => play(event, opts)).catch(() => {});
      }
      return;
    }

    const idx = poolIndices.get(key) ?? 0;
    const player = list[idx];
    poolIndices.set(key, (idx + 1) % list.length);

    if (typeof opts?.volume === 'number') {
      player.volume = Math.max(0, Math.min(1, opts.volume));
    }

    // expo-audio'da ses bitince playing=false olur ama konum sonda kalır;
    // her çalmada mutlaka başa sar (seekTo(0)) ve ardından oynat.
    player
      .seekTo(0)
      .then(() => {
        player.play();
      })
      .catch(() => {
        try {
          player.play();
        } catch {}
      });
  } catch {
    // Ses çalma hatası oyunu durdurmaz
  }
}
