// Parxi - ASMR Duyusal Geri Bildirim (feel.ts)
// Olayları ses (sound.ts) ve titreşim (expo-haptics) ile eşler.

import * as Haptics from 'expo-haptics';
import * as sound from './sound';

export type FeelEvent =
  | 'tap'
  | 'slide'
  | 'board'
  | 'full'
  | 'combo'
  | 'bump'
  | 'stuck'
  | 'win'
  | 'coin';

export interface FeelOpts {
  note?: number;
  sfx?: boolean;
  haptics?: boolean;
}

let globalSfx = true;
let globalHaptics = true;

export function configureFeel(opts: { sfx?: boolean; haptics?: boolean }): void {
  if (typeof opts.sfx === 'boolean') {
    globalSfx = opts.sfx;
    sound.setEnabled(opts.sfx);
  }
  if (typeof opts.haptics === 'boolean') {
    globalHaptics = opts.haptics;
  }
}

export function feel(event: FeelEvent, opts?: FeelOpts): void {
  const allowSfx = opts?.sfx ?? globalSfx;
  const allowHaptics = opts?.haptics ?? globalHaptics;

  // 1. Ses Çalma
  if (allowSfx) {
    if (event === 'tap') {
      sound.play('tap');
    } else if (event === 'slide') {
      sound.play('slide');
    } else if (event === 'board') {
      sound.play('board', { note: opts?.note ?? 0 });
    } else if (event === 'full') {
      sound.play('full');
    } else if (event === 'combo') {
      sound.play('combo');
    } else if (event === 'bump') {
      // bump kısık tap sesi
      sound.play('tap', { volume: 0.5 });
    } else if (event === 'stuck') {
      sound.play('stuck');
    } else if (event === 'win') {
      sound.play('win');
    } else if (event === 'coin') {
      sound.play('coin');
    }
  }

  // 2. Dokunsal Geri Bildirim (Haptics)
  if (allowHaptics) {
    try {
      if (event === 'tap') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } else if (event === 'board') {
        Haptics.selectionAsync().catch(() => {});
      } else if (event === 'full') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else if (event === 'combo') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }, 80);
      } else if (event === 'bump') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      } else if (event === 'stuck') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      } else if (event === 'win') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (event === 'coin') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    } catch {}
  }
}
