// Yolcu başları (SVG): önden (durak sırası) ve tepeden (araç koltuğu).
// Kural: gövde rengi hep oyundaki renk; görünüm yalnız başı (ve ellerin tonunu) değiştirir.
// Önden çizimlerde yüz 0..100 karesindedir; kulak, anten, şapka için kare dışına taşılır.

import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { RiderSkin } from '../game/skins';

const SKIN = '#FFD7B0';
const INK = '#2B2230';
const HAIR_COLORS = ['#3B2A1E', '#1A1D26', '#8A5A3B', '#C9822B', '#E8C547', '#6B3F2A', '#9AA3B2', '#B5452E'];
const HATS = ['cap', null, 'beanie', null, 'hood', null, 'cap', null] as const;

/** Ellerin rengi: kostüme uysun */
export const handTone = (skin: RiderSkin, human: string): string =>
  ({ kedi: '#F6A844', kopek: '#C98A55', robot: '#AEB9C9', astronot: '#FFFFFF', uzayli: '#7BE36B' })[skin] ?? human;

/** İki parlak göz */
function Eyes({ y = 52, dx = 18, rx = 6.5, ry = 8 }: { y?: number; dx?: number; rx?: number; ry?: number }) {
  return (
    <>
      {[-1, 1].map((d) => (
        <G key={d}>
          <Ellipse cx={50 + d * dx} cy={y} rx={rx} ry={ry} fill={INK} />
          <Circle cx={50 + d * dx + 2} cy={y - ry * 0.4} r={rx * 0.36} fill="#FFFFFF" />
        </G>
      ))}
    </>
  );
}

const Cheeks = ({ y = 68 }: { y?: number }) => (
  <>
    <Ellipse cx={22} cy={y} rx={8} ry={5} fill="#F0566E" opacity={0.35} />
    <Ellipse cx={78} cy={y} rx={8} ry={5} fill="#F0566E" opacity={0.35} />
  </>
);

const Smile = ({ y = 70 }: { y?: number }) => <Path d={`M40 ${y} Q50 ${y + 10} 60 ${y}`} stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />;

function HumanFace({ tone }: { tone: string }) {
  return (
    <>
      <Circle cx={3} cy={56} r={10} fill={tone} />
      <Circle cx={97} cy={56} r={10} fill={tone} />
      <Ellipse cx={50} cy={52} rx={48} ry={48} fill={tone} />
    </>
  );
}

function Hair({ seed }: { seed: number }) {
  const c = HAIR_COLORS[(seed * 3 + 1) % HAIR_COLORS.length];
  const cap = 'M2 50 C0 12 22 0 50 0 C78 0 100 12 98 50 C92 30 80 24 66 26 C48 30 20 24 2 50 Z';
  switch (seed % 8) {
    case 1:
      return <Path d="M2 54 C-2 14 24 -4 56 0 C86 3 100 20 98 48 C86 24 66 18 52 16 C42 34 18 34 2 54 Z" fill={c} />;
    case 2:
      return <Path d="M2 46 L8 14 L24 16 L30 -8 L46 8 L58 -12 L66 8 L86 0 L86 20 L98 46 C80 24 24 24 2 46 Z" fill={c} />;
    case 3:
      return (
        <>
          <Path d={cap} fill={c} />
          <Path d="M2 40 C-8 70 -4 96 10 100 C8 76 10 60 14 40 Z" fill={c} />
          <Path d="M98 40 C108 70 104 96 90 100 C92 76 90 60 86 40 Z" fill={c} />
        </>
      );
    case 4:
      return (
        <>
          <Circle cx={50} cy={-4} r={17} fill={c} />
          <Path d={cap} fill={c} />
        </>
      );
    case 5:
      return (
        <>
          {[[10, 30], [24, 10], [44, 2], [64, 4], [82, 16], [92, 34]].map(([x, y]) => (
            <Circle key={x} cx={x} cy={y} r={15} fill={c} />
          ))}
        </>
      );
    case 7:
      return (
        <>
          <Path d="M92 24 C116 30 112 62 96 74 C102 54 98 42 88 34 Z" fill={c} />
          <Path d={cap} fill={c} />
        </>
      );
    default:
      return <Path d={cap} fill={c} />;
  }
}

/** Yolcunun kendi rengindeki şapka/bere (kapüşon yüzün arkasında ayrıca çizilir) */
function ColorHat({ kind, color }: { kind: 'cap' | 'beanie'; color: string }) {
  if (kind === 'beanie') {
    return (
      <>
        <Path d="M4 36 C2 -2 26 -12 50 -12 C74 -12 98 -2 96 36 Z" fill={color} />
        <Rect x={0} y={22} width={100} height={17} rx={8} fill={color} />
        <Rect x={0} y={22} width={100} height={17} rx={8} fill="#000" opacity={0.16} />
        {[18, 34, 50, 66, 82].map((x) => (
          <Line key={x} x1={x} y1={25} x2={x} y2={36} stroke="#000" strokeOpacity={0.18} strokeWidth={3} />
        ))}
      </>
    );
  }
  return (
    <>
      <Path d="M6 34 C4 2 26 -10 50 -10 C74 -10 96 2 94 34 Z" fill={color} />
      <Circle cx={50} cy={-10} r={6} fill={color} />
      <Path d="M18 32 C34 24 66 24 82 32 C66 40 34 40 18 32 Z" fill={color} />
      <Path d="M18 32 C34 24 66 24 82 32 C66 40 34 40 18 32 Z" fill="#000" opacity={0.2} />
    </>
  );
}

function Klasik({ tone, seed, color }: { tone: string; seed: number; color?: string }) {
  const hat = color ? HATS[Math.abs(seed * 5 + 2) % 8] : null;
  return (
    <>
      {hat === 'hood' && <Path d="M50 -16 C100 -16 118 24 116 58 C114 96 88 114 50 114 C12 114 -14 96 -16 58 C-18 24 0 -16 50 -16 Z" fill={color} />}
      <HumanFace tone={tone} />
      <Eyes />
      <Cheeks />
      <Smile />
      {hat === 'cap' || hat === 'beanie' ? <ColorHat kind={hat} color={color!} /> : hat === 'hood' ? <Path d="M6 40 C18 8 82 8 94 40 C74 24 26 24 6 40 Z" fill={HAIR_COLORS[seed % 8]} /> : <Hair seed={seed} />}
    </>
  );
}

function Sapka({ tone }: { tone: string }) {
  return (
    <>
      <HumanFace tone={tone} />
      <Eyes y={56} />
      <Cheeks y={72} />
      {/* bıyık */}
      <Path d="M50 71 C40 64 28 70 24 66 C28 80 42 80 50 74 C58 80 72 80 76 66 C72 70 60 64 50 71 Z" fill="#5A3620" />
      {/* silindir şapka */}
      <Rect x={17} y={-38} width={66} height={60} rx={7} fill="#2F2A44" />
      <Rect x={17} y={2} width={66} height={15} fill="#E8483F" />
      <Rect x={24} y={-32} width={8} height={32} rx={4} fill="#FFFFFF" opacity={0.18} />
      <Ellipse cx={50} cy={22} rx={60} ry={10} fill="#2F2A44" />
    </>
  );
}

function Korsan({ tone }: { tone: string }) {
  return (
    <>
      <HumanFace tone={tone} />
      {/* sakal */}
      <Path d="M8 66 C14 104 36 112 50 112 C64 112 86 104 92 66 C78 78 64 72 50 74 C36 72 22 78 8 66 Z" fill="#6B3F2A" />
      <Path d="M38 82 Q50 92 62 82" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
      <G>
        <Ellipse cx={68} cy={52} rx={6.5} ry={8} fill={INK} />
        <Circle cx={70} cy={49} r={2.4} fill="#FFFFFF" />
      </G>
      {/* göz bandı */}
      <Line x1={2} y1={30} x2={96} y2={66} stroke={INK} strokeWidth={4} />
      <Ellipse cx={32} cy={53} rx={14} ry={12} fill={INK} />
      {/* üç köşeli kaptan şapkası */}
      <Path d="M-16 32 C-2 20 8 -26 50 -26 C92 -26 102 20 116 32 C84 20 16 20 -16 32 Z" fill="#23202E" />
      <Path d="M-16 32 C16 20 84 20 116 32" stroke="#F2C94C" strokeWidth={5} fill="none" />
      <Circle cx={50} cy={-6} r={9} fill="#FFFFFF" />
      <Circle cx={46} cy={-7} r={2.4} fill={INK} />
      <Circle cx={54} cy={-7} r={2.4} fill={INK} />
      <Path d="M36 10 L64 -2 M36 -2 L64 10" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
    </>
  );
}

function Kedi() {
  const fur = '#F6A844';
  return (
    <>
      <Path d="M4 42 L2 -22 L42 6 Z" fill={fur} />
      <Path d="M96 42 L98 -22 L58 6 Z" fill={fur} />
      <Path d="M10 24 L9 -8 L30 8 Z" fill="#FF9FB0" />
      <Path d="M90 24 L91 -8 L70 8 Z" fill="#FF9FB0" />
      <Ellipse cx={50} cy={54} rx={52} ry={47} fill={fur} />
      {/* alın çizgileri */}
      <Path d="M50 8 L50 27 M37 11 L40 25 M63 11 L60 25" stroke="#C76F1E" strokeWidth={6} strokeLinecap="round" />
      <Ellipse cx={50} cy={76} rx={30} ry={22} fill="#FFF3E0" />
      <Eyes y={49} dx={21} rx={8} ry={10} />
      <Path d="M43 63 Q50 60 57 63 L50 71 Z" fill="#E8607A" />
      <Path d="M50 71 Q46 82 38 77 M50 71 Q54 82 62 77" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      <Path d="M24 68 L-10 62 M24 76 L-8 80 M76 68 L110 62 M76 76 L108 80" stroke="#6B4A2B" strokeWidth={2.6} strokeLinecap="round" />
    </>
  );
}

function Kopek() {
  return (
    <>
      <Ellipse cx={50} cy={52} rx={49} ry={49} fill="#E3AC74" />
      {/* göz lekesi */}
      <Ellipse cx={69} cy={45} rx={19} ry={21} fill="#9A6238" />
      {/* sarkık kulaklar */}
      <Path d="M20 8 C-8 4 -24 36 -16 66 C-10 84 10 78 14 62 C18 44 22 26 32 14 Z" fill="#8A5230" />
      <Path d="M80 8 C108 4 124 36 116 66 C110 84 90 78 86 62 C82 44 78 26 68 14 Z" fill="#8A5230" />
      <Ellipse cx={50} cy={76} rx={31} ry={23} fill="#FFF1DC" />
      <Eyes y={47} dx={19} rx={7.5} ry={9} />
      <Path d="M43 87 C42 108 58 108 57 87 Z" fill="#FF6F86" />
      <Line x1={50} y1={89} x2={50} y2={99} stroke="#D94A66" strokeWidth={2.5} />
      <Ellipse cx={50} cy={66} rx={13} ry={9} fill={INK} />
      <Ellipse cx={46} cy={63} rx={4} ry={2.4} fill="#FFFFFF" opacity={0.7} />
      <Path d="M50 74 L50 83 M50 83 Q42 91 34 83 M50 83 Q58 91 66 83" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
    </>
  );
}

function Robot() {
  return (
    <>
      <Line x1={50} y1={6} x2={50} y2={-24} stroke="#66728A" strokeWidth={6} />
      <Circle cx={50} cy={-27} r={10} fill="#FF4D4D" />
      <Circle cx={47} cy={-30} r={3} fill="#FFFFFF" opacity={0.8} />
      <Rect x={-13} y={36} width={16} height={32} rx={6} fill="#66728A" />
      <Rect x={97} y={36} width={16} height={32} rx={6} fill="#66728A" />
      <Rect x={1} y={4} width={98} height={94} rx={24} fill="#AEB9C9" />
      <Path d="M14 14 Q50 4 86 14" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* ekran yüz */}
      <Rect x={11} y={25} width={78} height={60} rx={17} fill="#1F2A44" />
      <Ellipse cx={33} cy={49} rx={10} ry={12} fill="#3DF5FF" />
      <Ellipse cx={67} cy={49} rx={10} ry={12} fill="#3DF5FF" />
      <Circle cx={36} cy={45} r={3.5} fill="#FFFFFF" />
      <Circle cx={70} cy={45} r={3.5} fill="#FFFFFF" />
      <Path d="M36 68 Q50 80 64 68" stroke="#3DF5FF" strokeWidth={5} strokeLinecap="round" fill="none" />
      {[12, 88].map((x) => (
        <Circle key={x} cx={x} cy={15} r={3.5} fill="#66728A" />
      ))}
    </>
  );
}

function Astronot({ tone }: { tone: string }) {
  return (
    <>
      <Line x1={90} y1={0} x2={104} y2={-20} stroke="#8794AE" strokeWidth={6} />
      <Circle cx={106} cy={-23} r={8} fill="#FF4D4D" />
      {/* beyaz kask: açık zeminde seçilsin diye lacivert-gri kenarlı */}
      <Circle cx={50} cy={48} r={64} fill="#FFFFFF" stroke="#7F8DAA" strokeWidth={6} />
      <Rect x={-23} y={32} width={16} height={32} rx={7} fill="#FF7A1A" />
      <Rect x={107} y={32} width={16} height={32} rx={7} fill="#FF7A1A" />
      {/* vizör: içinde yüz görünür */}
      <Ellipse cx={50} cy={50} rx={49} ry={43} fill="#2E4A7D" stroke="#F2A62B" strokeWidth={8} />
      <Ellipse cx={50} cy={56} rx={34} ry={33} fill={tone} />
      <Path d="M19 46 C24 16 76 16 81 46 C68 36 32 36 19 46 Z" fill="#5A3620" />
      <Eyes y={54} dx={14} rx={5.5} ry={7} />
      <Smile y={69} />
      <Path d="M16 38 C22 22 36 14 48 13" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.75} />
      <Circle cx={85} cy={62} r={4} fill="#FFFFFF" opacity={0.6} />
      {/* boyun halkası */}
      <Rect x={14} y={100} width={72} height={13} rx={6} fill="#AEB9C9" />
    </>
  );
}

function Uzayli() {
  return (
    <>
      <Path d="M32 8 Q18 -14 12 -24 M68 8 Q82 -14 88 -24" stroke="#4FB845" strokeWidth={6} fill="none" strokeLinecap="round" />
      <Circle cx={11} cy={-27} r={10} fill="#C86BFF" />
      <Circle cx={89} cy={-27} r={10} fill="#C86BFF" />
      <Circle cx={8} cy={-30} r={3} fill="#FFFFFF" />
      <Circle cx={86} cy={-30} r={3} fill="#FFFFFF" />
      <Path d="M50 -4 C92 -4 112 22 110 46 C108 74 74 108 50 108 C26 108 -8 74 -10 46 C-12 22 8 -4 50 -4 Z" fill="#7BE36B" />
      <Ellipse cx={34} cy={14} rx={17} ry={8} fill="#FFFFFF" opacity={0.3} />
      {[-1, 1].map((d) => (
        <G key={d} transform={`rotate(${d * -24} ${50 + d * 25} 54)`}>
          <Ellipse cx={50 + d * 25} cy={54} rx={16} ry={23} fill="#141A2B" />
          <Ellipse cx={50 + d * 25 + 5} cy={43} rx={5} ry={7} fill="#FFFFFF" />
          <Circle cx={50 + d * 25 - 6} cy={66} r={3} fill="#7FD8FF" />
        </G>
      ))}
      <Circle cx={45} cy={75} r={2} fill="#2F7A2A" />
      <Circle cx={55} cy={75} r={2} fill="#2F7A2A" />
      <Path d="M38 85 Q50 97 62 85 Z" fill="#23506B" />
      <Ellipse cx={14} cy={72} rx={8} ry={5} fill="#FF7FB0" opacity={0.45} />
      <Ellipse cx={86} cy={72} rx={8} ry={5} fill="#FF7FB0" opacity={0.45} />
    </>
  );
}

/** Önden baş. `s` = yüz boyu; süsler karenin dışına taşar. */
export const HeadFront = memo(function HeadFront({ skin, s, seed = 1, tone, color }: { skin: RiderSkin; s: number; front?: boolean; seed?: number; tone?: string; color?: string }) {
  const face = tone ?? SKIN;
  const art =
    skin === 'sapka' ? <Sapka tone={face} />
    : skin === 'korsan' ? <Korsan tone={face} />
    : skin === 'kedi' ? <Kedi />
    : skin === 'kopek' ? <Kopek />
    : skin === 'robot' ? <Robot />
    : skin === 'astronot' ? <Astronot tone={face} />
    : skin === 'uzayli' ? <Uzayli />
    : <Klasik tone={face} seed={seed} color={color} />;
  return (
    <View style={{ width: s, height: s }}>
      <Svg style={{ position: 'absolute', left: -s * 0.3, top: -s * 0.45 }} width={s * 1.6} height={s * 1.65} viewBox="-30 -45 160 165">
        {art}
      </Svg>
    </View>
  );
});

// ---------- Tepeden (koltukta) ----------

function top(skin: RiderSkin) {
  const round = (fill: string, r = 36) => <Circle cx={50} cy={50} r={r} fill={fill} stroke="#000" strokeOpacity={0.25} strokeWidth={3} />;
  switch (skin) {
    case 'sapka':
      return (
        <>
          {round('#2F2A44', 48)}
          <Circle cx={50} cy={50} r={30} fill="#E8483F" />
          <Circle cx={50} cy={50} r={23} fill="#2F2A44" />
        </>
      );
    case 'korsan':
      return (
        <>
          <Path d="M50 2 L96 68 Q50 98 4 68 Z" fill="#23202E" stroke="#F2C94C" strokeWidth={6} strokeLinejoin="round" />
          <Circle cx={50} cy={52} r={12} fill="#FFFFFF" />
        </>
      );
    case 'kedi':
      return (
        <>
          <Path d="M12 48 L12 2 L46 18 Z M88 48 L88 2 L54 18 Z" fill="#F6A844" />
          {round('#F6A844')}
          <Path d="M50 18 L50 46 M36 22 L40 44 M64 22 L60 44" stroke="#C76F1E" strokeWidth={6} strokeLinecap="round" />
        </>
      );
    case 'kopek':
      return (
        <>
          {round('#E3AC74')}
          <Ellipse cx={14} cy={54} rx={13} ry={28} fill="#8A5230" />
          <Ellipse cx={86} cy={54} rx={13} ry={28} fill="#8A5230" />
          <Ellipse cx={62} cy={40} rx={14} ry={13} fill="#9A6238" />
        </>
      );
    case 'robot':
      return (
        <>
          <Rect x={14} y={14} width={72} height={72} rx={18} fill="#AEB9C9" stroke="#66728A" strokeWidth={6} />
          <Circle cx={50} cy={50} r={15} fill="#FF4D4D" />
          <Circle cx={45} cy={45} r={5} fill="#FFFFFF" opacity={0.8} />
        </>
      );
    case 'astronot':
      return (
        <>
          <Circle cx={50} cy={50} r={45} fill="#FFFFFF" stroke="#7F8DAA" strokeWidth={7} />
          <Path d="M62 20 C88 30 88 70 62 80 C72 62 72 38 62 20 Z" fill="#2E4A7D" stroke="#F2A62B" strokeWidth={5} />
          <Rect x={20} y={42} width={24} height={16} rx={5} fill="#FF7A1A" />
        </>
      );
    case 'uzayli':
      return (
        <>
          <Path d="M36 26 L18 4 M64 26 L82 4" stroke="#4FB845" strokeWidth={6} strokeLinecap="round" />
          <Circle cx={17} cy={4} r={8} fill="#C86BFF" />
          <Circle cx={83} cy={4} r={8} fill="#C86BFF" />
          {round('#7BE36B', 38)}
          <Ellipse cx={38} cy={36} rx={14} ry={8} fill="#FFFFFF" opacity={0.35} />
        </>
      );
    default:
      return (
        <>
          {round(SKIN)}
          <Path d="M14 46 C16 4 84 4 86 46 C70 30 30 30 14 46 Z" fill="#5A3620" />
        </>
      );
  }
}

/** Tepeden baş. `s` = baş çapı. */
export const HeadTop = memo(function HeadTop({ skin, s }: { skin: RiderSkin; s: number }) {
  return (
    <Svg width={s * 1.3} height={s * 1.3} viewBox="0 0 100 100">
      {top(skin)}
    </Svg>
  );
});
