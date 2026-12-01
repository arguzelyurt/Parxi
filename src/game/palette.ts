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

// Açık pastel renk sistemi: göz yormayan, uzun süreli oynamaya uygun yumuşak tonlar
export const UI = {
  bg: '#EBF5FB', // Yumuşak pastel gökyüzü, ana zemin
  bg2: '#F5F8FC', // İkincil pastel zemin
  panel: '#FFFFFF', // Kart
  panelHi: '#EDF3FA', // Seçili / basılı kart
  rail: '#DCE4EE', // Pastel asfalt / ray
  railEdge: '#C8D5E6', // Pastel kenarlık
  text: '#24314C', // Yumuşak koyu mürekkep
  dim: '#63718E', // İkincil metin (beyaz üzerinde ≥ 4.5:1)
  accent: '#4A90E2', // Yumuşak okyanus mavisi
  gold: '#F5A623', // Sıcak pastel güneş
  danger: '#EE6C6C', // Pastel mercan
  secret: '#9B72F2', // Pastel lavanta
  mint: '#36C485', // Pastel nane
  grass: '#CBEAD2', // Pastel çimen
  shadow: 'rgba(36,49,76,0.10)', // Yumuşak kart gölgesi
};
