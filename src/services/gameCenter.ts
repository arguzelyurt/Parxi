// Game Center (yalnız iOS). Yerel modül modules/game-center; Android, web ve Expo Go'da sessizce yok sayılır.

import { requireOptionalNativeModule } from 'expo';
import { achievementProgress, AchievementState, improvedSince } from '../core/achievements';

interface Native {
  authenticate(): Promise<boolean>;
  report(progress: Record<string, number>): Promise<boolean>;
  show(): Promise<boolean>;
}

const native = requireOptionalNativeModule<Native>('GameCenter');
let signedIn: Promise<boolean> | null = null;
let sent: Record<string, number> = {};

export const gameCenterSupported = !!native;

const signIn = () => (signedIn ??= native ? native.authenticate().catch(() => false) : Promise.resolve(false));

/** Kayıt her değiştiğinde çağrılır; yalnız ilerleyen başarımlar gönderilir. */
export async function syncAchievements(p: AchievementState): Promise<void> {
  if (!native || !(await signIn())) return;
  const next = improvedSince(achievementProgress(p), sent);
  if (!Object.keys(next).length) return;
  sent = { ...sent, ...next };
  const ok = await native.report(next).catch(() => false);
  // gönderilemediyse bir sonraki değişiklikte yeniden denensin
  if (!ok) for (const id of Object.keys(next)) delete sent[id];
}

/** false: Game Center'a giriş yapılmamış */
export async function showAchievements(): Promise<boolean> {
  if (!native || !(await signIn())) return false;
  return native.show().catch(() => false);
}
