// Renk paleti: birbirinden kolay ayrılan doygun renkler. scripts/make_vehicles.py ile aynı sıra.
export const COLORS = [
  '#E53935', // 0 kırmızı
  '#FF7A00', // 1 turuncu
  '#FFC400', // 2 sarı
  '#1FAF4B', // 3 yeşil
  '#00B5D1', // 4 turkuaz
  '#2962FF', // 5 mavi
  '#8E2DE2', // 6 mor
  '#FF4FA8', // 7 pembe
  '#F4F1DE', // 8 krem
  '#A0673F', // 9 kahve
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Açık renk sistemi ve makul boyutlar (Faz 6 Aşama A)
export const UI = {
  bg: '#DFF3FF', // Gökyüzü, ana zemin
  bg2: '#F4F7FB', // ikincil zemin
  panel: '#FFFFFF', // kart
  panelHi: '#EEF4FB', // seçili / basılı kart
  rail: '#CBD5E1', // ray, ayraç
  railEdge: '#B9C7DB', //
  text: '#1F2A44', // Mürekkep
  dim: '#5B6785', // ikincil metin (beyaz üzerinde ≥ 4.5:1)
  accent: '#3A86FF', // Okyanus
  gold: '#FFB020', // Güneş, ana düğme
  danger: '#FF5A5F', // Mercan
  secret: '#8B5CF6', // Üzüm
  mint: '#22C27A', // Nane
  grass: '#BDEBC8', // çimen
  shadow: 'rgba(31,42,68,0.12)', // "basılabilir" alt gölge (0 3–5px 0)
};
