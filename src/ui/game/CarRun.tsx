// Parxi - Araç koşusu (CarRun.tsx)
// Onaylanan "Turbo kaymalı giriş" prototipinin React Native karşılığı:
// yuvarlatılmış köşeli rota, turbo hızlanma, virajlarda kayma + lastik izi,
// turbo alevi, hız çizgileri, egzoz dumanı ve girişte parlama/halka/kıvılcım.
// Hepsi zamandan türetilir (parçacık state'i yok): kare başına `now` yeter.

import React from 'react';
import { View } from 'react-native';
import { Text } from '../Text';

export interface Pt {
  x: number;
  y: number;
}
export interface PathPt extends Pt {
  d: number;
  ang: number;
  curv: number;
}
export interface RunPath {
  P: PathPt[];
  L: number;
}
export interface Mark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tPass: number; // saniye (koşunun başından)
}

const STEP = 3;

/** Köşeleri yuvarlanmış rota (prototipteki buildPath) */
export function buildPath(pts: Pt[], r: number): RunPath {
  const raw: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const l2 = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = { x: b.x - ((b.x - a.x) / l1) * rr, y: b.y - ((b.y - a.y) / l1) * rr };
    const p2 = { x: b.x + ((c.x - b.x) / l2) * rr, y: b.y + ((c.y - b.y) / l2) * rr };
    raw.push(p1);
    for (let k = 1; k <= 10; k++) {
      const t = k / 10;
      const u = 1 - t;
      raw.push({ x: u * u * p1.x + 2 * u * t * b.x + t * t * p2.x, y: u * u * p1.y + 2 * u * t * b.y + t * t * p2.y });
    }
  }
  raw.push(pts[pts.length - 1]);
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
  const L = cum[cum.length - 1] || 1;
  const n = Math.max(2, Math.floor(L / STEP));
  const P: PathPt[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const d = Math.min(L, (i * L) / n);
    while (j < cum.length - 2 && cum[j + 1] < d) j++;
    const t = (d - cum[j]) / (cum[j + 1] - cum[j] || 1);
    P.push({ x: raw[j].x + (raw[j + 1].x - raw[j].x) * t, y: raw[j].y + (raw[j + 1].y - raw[j].y) * t, d, ang: 0, curv: 0 });
  }
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(P.length - 1, i + 1)];
    P[i].ang = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 4)];
    const b = P[Math.min(P.length - 1, i + 4)];
    P[i].curv = angDiff(b.ang, a.ang);
  }
  return { P, L };
}

function angDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Rotada d mesafesindeki nokta */
export function at(path: RunPath, dist: number): PathPt {
  const P = path.P;
  const d = Math.max(0, Math.min(path.L, dist));
  const f = (d / path.L) * (P.length - 1);
  const i = Math.min(P.length - 2, Math.floor(f));
  const t = f - i;
  const a = P[i];
  const b = P[i + 1];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d, ang: a.ang + angDiff(b.ang, a.ang) * t, curv: a.curv + (b.curv - a.curv) * t };
}

/** Turbo: önce hafif kalkış, sonra fırlama, sonda yumuşak duruş (prototip) */
export const easeTurbo = (t: number) => (t < 0.25 ? (t / 0.25) * (t / 0.25) * 0.14 : 0.14 + 0.86 * (1 - Math.pow(1 - (t - 0.25) / 0.75, 2.2)));

/** easeTurbo'nun tersi (mesafe oranı -> zaman oranı) */
function invTurbo(f: number) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (easeTurbo(mid) < f) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Virajlarda iki tekerleğin lastik izi parçaları */
export function makeMarks(path: RunPath, dur: number): Mark[] {
  const out: Mark[] = [];
  let last: Record<number, Pt> | null = null;
  for (let d = 0; d <= path.L; d += 7) {
    const p = at(path, d);
    const k = Math.min(1, Math.abs(p.curv) * 2.4);
    if (k <= 0.2) {
      last = null;
      continue;
    }
    const c = Math.cos(p.ang);
    const s = Math.sin(p.ang);
    const tPass = dur * invTurbo(d / path.L);
    const cur: Record<number, Pt> = {};
    for (const side of [-1, 1]) {
      const x = p.x - c * 14 - s * side * 9;
      const y = p.y - s * 14 + c * side * 9;
      cur[side] = { x, y };
      if (last && last[side]) out.push({ x1: last[side].x, y1: last[side].y, x2: x, y2: y, tPass });
    }
    last = cur;
  }
  return out;
}

const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const seg = (x1: number, y1: number, x2: number, y2: number, h: number, color: string, opacity: number, key: string) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <View
      key={key}
      style={{
        position: 'absolute',
        left: (x1 + x2) / 2 - len / 2,
        top: (y1 + y2) / 2 - h / 2,
        width: len,
        height: h,
        borderRadius: h / 2,
        backgroundColor: color,
        opacity,
        transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
      }}
    />
  );
};

const disc = (x: number, y: number, r: number, color: string, opacity: number, key: string) => (
  <View key={key} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, opacity }} />
);

export interface Run {
  path: RunPath;
  dur: number; // saniye
  start: number; // ms
  marks: Mark[];
}

/** Aracın durumu (konum, açı, kayma) — gövdeyi çizen bileşen bunu kullanır */
export function carPose(run: Run, now: number) {
  const el = Math.max(0, (now - run.start) / 1000);
  const u = Math.min(1, el / run.dur);
  const d = run.path.L * easeTurbo(u);
  const p = at(run.path, d);
  const k = Math.min(1, Math.abs(p.curv) * 2.4);
  const drift = -Math.sign(p.curv || 1) * k * 0.5;
  return { u, el, p, drift };
}

/** Araç gövdesinin arkasındaki efektler: iz, çizgiler, duman, alev */
export function RunFx({ run, now, full }: { run: Run; now: number; full: boolean }) {
  const { u, el, p } = carPose(run, now);
  const nodes: React.ReactNode[] = [];
  const c = Math.cos(p.ang);
  const s = Math.sin(p.ang);
  if (!full) return null;
  // lastik izleri (viraj boyunca, soluyor)
  run.marks.forEach((m, i) => {
    const age = el - m.tPass;
    if (age < 0 || age > 2.2) return;
    nodes.push(seg(m.x1, m.y1, m.x2, m.y2, 3, '#28283C', 0.4 * (1 - age / 2.2), `mk${i}`));
  });
  // hız çizgileri
  const LN = 12;
  for (let i = 0; i < LN; i++) {
    const ts = (i / LN) * run.dur * 0.92;
    const age = el - ts;
    if (age < 0 || age > 0.28) continue;
    const q = at(run.path, run.path.L * easeTurbo(ts / run.dur));
    const qc = Math.cos(q.ang);
    const qs = Math.sin(q.ang);
    const off = (rnd(i, 1) - 0.5) * 34;
    const len = 24 + rnd(i, 2) * 26;
    const drift = age * 60;
    const x0 = q.x - qc * (30 + drift) - qs * off;
    const y0 = q.y - qs * (30 + drift) + qc * off;
    nodes.push(seg(x0, y0, x0 - qc * len, y0 - qs * len, 2.5, '#FFFFFF', 0.8 * (1 - age / 0.28), `ln${i}`));
  }
  // egzoz dumanı (sıcak tozlar)
  const PF = 16;
  for (let i = 0; i < PF; i++) {
    const ts = (i / PF) * run.dur * 0.9;
    const age = el - ts;
    if (age < 0 || age > 0.32) continue;
    const q = at(run.path, run.path.L * easeTurbo(ts / run.dur));
    const t = age / 0.32;
    nodes.push(disc(q.x - Math.cos(q.ang) * (32 + age * 40), q.y - Math.sin(q.ang) * (32 + age * 40), 3 + 6 * t, '#FFD27A', 0.8 * (1 - t), `pf${i}`));
  }
  // turbo alevi (yola çıkarken)
  if (u < 0.7) {
    const f = 14 + Math.abs(Math.sin(el * 55)) * 10;
    const bx = p.x - c * 30;
    const by = p.y - s * 30;
    nodes.push(seg(bx, by, bx - c * f, by - s * f, 9, '#FFB020', 0.95, 'fl1'));
    nodes.push(seg(bx, by, bx - c * f * 0.55, by - s * f * 0.55, 5, '#FFF3B0', 0.95, 'fl2'));
  }
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>{nodes}</View>;
}

export interface Arrival {
  key: string;
  x: number;
  y: number;
  start: number;
  /** son araç: coin yazısı */
  coin?: number;
  full: boolean;
}
export const ARRIVAL_MS = 1300;

/** Girişte parlama, halka, kıvılcımlar ve (son araçta) +coin yazısı */
export function ArrivalFx({ a, now }: { a: Arrival; now: number }) {
  const t = Math.max(0, (now - a.start) / 1000);
  if (t > ARRIVAL_MS / 1000) return null;
  const nodes: React.ReactNode[] = [];
  const flash = Math.max(0, 1 - t * 2.4);
  if (a.full && flash > 0) nodes.push(disc(a.x, a.y, 60, '#FFFFFF', 0.7 * flash, 'fx-f'));
  const ringT = Math.min(1, t / 0.7);
  if (a.full && ringT < 1) {
    const r = 10 + ringT * 70;
    nodes.push(
      <View
        key="fx-r"
        style={{ position: 'absolute', left: a.x - r, top: a.y - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 6 * (1 - ringT) + 1, borderColor: '#FFBE28', opacity: 1 - ringT }}
      />,
    );
  }
  if (a.full) {
    for (let i = 0; i < 9; i++) {
      const ang = rnd(i, 3) * Math.PI * 2;
      const v = 60 + rnd(i, 4) * 110;
      const life = 0.7 + rnd(i, 5) * 0.4;
      if (t > life) continue;
      nodes.push(
        <Text key={`sp${i}`} style={{ position: 'absolute', left: a.x + Math.cos(ang) * v * t - 8, top: a.y + Math.sin(ang) * v * t - 10, fontSize: 14 + rnd(i, 6) * 8, color: '#FFE27A', opacity: 1 - t / life }}>
          ✦
        </Text>,
      );
    }
  }
  if (a.coin) {
    nodes.push(
      <Text
        key="coin"
        style={{
          position: 'absolute',
          left: a.x - 50,
          width: 100,
          textAlign: 'center',
          top: a.y - 24 - t * 55,
          fontSize: 26,
          fontWeight: '900',
          color: '#FFD23C',
          opacity: Math.max(0, 1 - Math.max(0, t - 0.7) / 0.6),
          textShadowColor: '#1A1C26',
          textShadowRadius: 4,
        }}
      >
        {`+${a.coin} 🪙`}
      </Text>,
    );
  }
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>{nodes}</View>;
}
