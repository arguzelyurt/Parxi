# Parxi Faz 6 — Antigravity görev dosyası

Bu dosya, Faz 6'yı ("açık, canlı ve ASMR") kodlayacak ajan için hazırlanmış tam görev tanımıdır. Kaynak plan: `docs/PLAN-RENKLI-ASMR.md`. Bu dosya o planı uygulanabilir adımlara, dosya yollarına ve kabul ölçütlerine çevirir. İkisi çelişirse **bu dosya** geçerlidir.

Tasarım referansları depo içindedir. Tarayıcıda dosyadan açılır, internet gerekmez:

| Dosya | Ne gösterir |
|---|---|
| `docs/antigravity/ref/ana-sayfa.html` + `.png` | Açık ana sayfa (Aşama A) |
| `docs/antigravity/ref/renk-boyut.html` + `.png` | Renk ve boyut sistemi (Aşama A) |
| `docs/antigravity/ref/harita.html` + `.png` | Katlı otopark haritası, açık zemin (Aşama A) |
| `docs/antigravity/ref/oyun-canli.html` + `.png` | **Oyun ekranı, hareketli ve sesli** (Aşama B). Zamanlamaların asıl kaynağı `render(t)` fonksiyonudur |
| `docs/antigravity/ref/sesler.html` | 8 olayın sesi, "Dinle" düğmeli (Aşama B) |
| `docs/antigravity/ref/temalar.html` + `.png` | Tema mağazası, para türü filtreleri (Aşama C) |

Referans HTML'ler web taslağıdır. Uygulamada aynı görünüm, zamanlama ve ses React Native ile kurulur. HTML kodu uygulamaya kopyalanmaz.

---

## 0. Kurallar (her aşamada geçerli)

1. **`AGENTS.md`'yi oku ve uy.** Bu proje Expo SDK 58 kullanır (`package.json` → `expo ~58`). Expo API'lerini hafızadan yazma. `https://docs.expo.dev/versions/v58.0.0/` belgelerine bak. Paket eklemek için `npx expo install <paket>` kullan.
2. **Oyun kuralları değişmez.** Şunlara dokunma: `src/core/rules.ts`, `generator.ts`, `solver.ts`, seviye üretimi, yıldız hesabı, güçlendiricilerin etkisi, ekonomi sayıları (`prices.ts`, `monetization.ts` → `ECONOMY`). Değişen yalnız **sunum** (renk, boyut, hareket, ses) ve Aşama C'deki **tema satın alma kuralları**.
3. **Araç ve yolcu çizimleri aynen kalır.**
   - Araçlar: `assets/vehicles/*.png`, `src/game/vehicleImages.ts`, `VehicleView`.
   - Yolcular: `PersonView` (baş + renkli gövde), `RiderTop`.
   - Yuvarlak top gibi yolcu veya basit blob araç **çizilmez**. Kullanıcı bunu açıkça reddetti.
4. **Her aşamanın sonunda** sırayla:
   - `npx tsc --noEmit`, hata 0.
   - `npm test`, bütün testler geçer (şu an `tsx --test src/core/*.test.ts`).
   - `npx expo lint` çalıştır.
   - Web'de aç ve ekranları referansla karşılaştır: `npx expo start --web` ya da `npx expo export -p web`.
   - Ayrı bir commit at ve push et. Mesaj biçimi: `Faz 6A: ...`, `Faz 6B: ...`.
5. **Metinler** `src/i18n/tr.ts` ve `src/i18n/en.ts` içinde, iki dilde birden eklenir. `src/core/i18n.test.ts` anahtar eşitliğini denetler.
6. **"Hareketi azalt":** `src/ui/anim.tsx` → `useReduceMotion()`. Açıkken süs hareketleri durur: bulut, sallanma, zıplayan harfler, konfeti. Oyun bilgisi veren hareketler kısalarak kalır: araç durağa gider, yolcu biner.
7. **Performans:** Animasyonlarda `useNativeDriver: true` kullanılır, yalnız transform ve opacity değişir. Aynı anda en çok 24 konfeti ve 6 toz parçası olur.
8. **iPad:** Ortalanmış sütun düzeni (`src/ui/layout.ts`) korunur.
9. **Navigasyon:** Bu proje Expo Router kullanmıyor (`src/app/` yok; ekranlar `App.tsx` içinden açılıyor). `AGENTS.md`'deki Expo Router bölümü bu projeye uymaz. Navigasyon yapısını değiştirme, Expo Router ekleme.
10. **Native modül:** `expo-audio` native modüldür. Eklendikten sonra yeni bir geliştirme ya da TestFlight derlemesi gerekir (`eas build`). `ios/` ve `android/` klasörleri elle düzenlenmez.

---

## Aşama A — Açık renk sistemi ve makul boyutlar

### A1. Renk token'ları: `src/game/palette.ts`
`UI` nesnesi tek ve açık bir sete dönüşür, koyu değerler silinir. Anahtar adları korunur; böylece bütün ekranlar kendiliğinden geçer. Gerekirse yeni anahtar eklenir.

| Anahtar | Yeni değer | Not |
|---|---|---|
| `bg` | `#DFF3FF` | Gökyüzü, ana zemin |
| `bg2` | `#F4F7FB` | ikincil zemin |
| `panel` | `#FFFFFF` | kart |
| `panelHi` | `#EEF4FB` | seçili / basılı kart |
| `rail` | `#CBD5E1` | ray, ayraç |
| `railEdge` | `#B9C7DB` | |
| `text` | `#1F2A44` | Mürekkep |
| `dim` | `#5B6785` | ikincil metin (beyaz üzerinde ≥ 4.5:1) |
| `accent` | `#3A86FF` | Okyanus |
| `gold` | `#FFB020` | Güneş, ana düğme |
| `danger` | `#FF5A5F` | Mercan |
| `secret` | `#8B5CF6` | Üzüm |
| yeni `mint` | `#22C27A` | Nane |
| yeni `grass` | `#BDEBC8` | çimen |
| yeni `shadow` | `rgba(31,42,68,0.12)` | "basılabilir" alt gölge (`0 3–5px 0`) |

- `COLORS` (yolcu ve araç renkleri, 10 adet) **değişmez**.
- Koyu zemin için yazılmış beyaz metinleri tara. Örnek: `color: UI.bg` ile seçili segment yazısı (`SettingsScreen` → `segText`). Açık zeminde okunur hale getir; seçili segment rengi `accent`, yazısı beyaz.
- `src/ui/kit.tsx` kart stili: beyaz zemin, köşe 18–24, alt gölge `shadow`.
- `app.json`:
  - `userInterfaceStyle: "light"`.
  - Üç `backgroundColor` alanı (`#0F1B2D`) → `#DFF3FF`.
- `App.tsx`: `<StatusBar style="dark" />`.

### A2. Boyutlar
`src/ui/Text.tsx`, `kit.tsx`, `TabBar.tsx`, `HomeScreen.tsx` ve ekranların başlıkları:

| Öğe | Şimdi | Yeni |
|---|---|---|
| Ekran başlığı | 30 | 22 |
| Oyna düğmesi yazısı | 28 | 22 |
| Kart başlığı | 20 | 16–17 |
| Kısayol kartı yüksekliği | 88 | 64 pt |
| Sekme çubuğu | 78 | 70 pt |
| Metin / etiket | 15 / 13 | 13 / 11 |

Dokunma alanı en az 44 pt kalır (`hitSlop` kullanılabilir). Font Nunito (600–900) kalır.

### A3. Ana sayfa: `src/ui/HomeScreen.tsx`
Referans: `ref/ana-sayfa.png`.
- **Zemin:**
  - Gökyüzü `#DFF3FF`; alt 300 pt çimen `#BDEBC8` ve tepe kavisi `#A6E3B6`.
  - İki beyaz bulut yatayda kayar (24 s ve 31 s, sonsuz).
  - Sağ üstte güneş: 54 pt `#FFD23F`, halkası `rgba(255,210,63,.25)`.
- **Başlık:** "Parxi" harfleri renkli. Her harf 6 pt yukarı-aşağı zıplar; harfler arası 0,15 s gecikme, 1,6 s döngü.
- **Vitrin arabası:** Kullanıcının vitrine koyduğu araba (bugünkü `Showcase` mantığı). 6 pt süzülür.
- **"Kaldığın yerden" kartı:** Beyaz kart; harita adı, seviye ve ilerleme çubuğu.
- **"Oyna · Seviye N" düğmesi:**
  - Zemin `#FFB020`, alt gölge `#E0901A`.
  - Üzerinden 3 s'de bir ışık şeridi geçer (`skewX(-20deg)` beyaz şerit, `translateX` −120% → 260%).
- **Kısayollar:** 4'lü sıra (Günlük, Görevler, Sandık, Temalar). Her biri 64 pt beyaz kart ve ikon (`assets/icons/*.png`). Bildirim rozeti kırmızı daire.
- **Sekme çubuğu:** Beyaz. Seçili sekme renkli hap (accent zemin, beyaz ikon ve yazı).

### A4. Bütün ekranlar
Aynı açık dile geçer:
- `MarketScreen`, `MarketExtras`, `ShopSheet`, `ChestOpen`
- `GarageScreen`, `Cosmetics`, `DailyScreen`, `SettingsScreen`, `MissionsPanel`
- `Lives`, `AccountSheet`, `Sheet`
- Kazanma ve tıkanma kartları (`GameScreen` içinde)

Kontrol: hiçbir ekranda `#0F1B2D` ya da koyu panel kalmaz (`grep -rn "0F1B2D\|#13\|#1A2" src` temiz). Uygulama ikonu ve açılış ekranı açık zemine uyarlanır (`assets/` içindeki splash zemini ve `app.json`).

### A5. Harita: `MapScreen.tsx`, `FloorView.tsx`
Referans: `ref/harita.png`. Yapı ve kurallar aynı kalır, yalnız renk değişir:
- Gökyüzü zemin, beyaz kat kartları.
- Kat etiketi rengi `src/game/mapThemes.ts` → `MapTheme` renklerinden gelir.
- Açık kat yeşil çerçeveli olur, kilitli kat gri ve kilit ikonlu.
- Sağda gri asfalt ve sarı kesik şeritli rampa.
- "Giriş" düğmesi sarı.

### A kabul ölçütleri
- [ ] Bütün sekmeler ve pencereler açık zeminde; koyu yüzey kalmadı.
- [ ] Başlık, düğme ve kısayol boyutları tablodaki gibi.
- [ ] Metin kontrastı en az 4.5:1 (`dim` beyaz ve `#DFF3FF` üzerinde).
- [ ] "Hareketi azalt" açıkken ana sayfa ve harita süsleri duruyor.
- [ ] `tsc`, `test` ve `lint` temiz; commit `Faz 6A`.

---

## Aşama B — Oyun ekranı ve ASMR anları

Dosya: `src/ui/GameScreen.tsx` (~1200 satır). Gerekirse efektler yeni dosyalara bölünebilir: `src/ui/game/Effects.tsx` (halka, toz, konfeti, rozet), `src/game/sound.ts` (ses havuzu), `src/game/feel.ts` (olay → ses + titreşim).
**Referans:** `ref/oyun-canli.html`. Sayfayı aç, "Sesi aç"a bas, 6,8 s döngüyü izle. Bütün sayılar `render(t)` içindedir.

### B0. Bugünkü yapı (değiştirilecek yerler)
- **Sabitler:** `ROAD=8`, `EXIT_MS=230`, `LEAVE_MS=420`, `BUMP_MS=260`.
- **`haptic(kind)`** (satır ~136): tap/bump/leave/win/warning için `expo-haptics` çağırır.
- **Hareket döngüsü:** `requestAnimationFrame` döngüsü `moving` / `leaving` / `bump` durumlarında çalışır. Hareket eden araç kendi yönünde düz kayıp **soluyor** (`dist = k²·…`). Bu düz ışınlanma hissi değişecek.
- **Biniş:** her `stepMs = SPEED_MS[progress.speed]` (`slow` 150, `normal` 95, `fast` 55 ms) aralığıyla bir `setTimeout` + `boardOne()`. Araç dolunca `departed` → `leaving`.
- **Bileşenler:**
  - `LotVehicle`: otoparktaki araç.
  - `VehicleView`: sprite, `ROT` ile döner.
  - `DockVehicle`: durakta; `CABIN` / `seatGrid` + `RiderTop`.
  - `PersonView`: sıradaki yolcu.
  - `RiderTop`: koltuktaki yolcu, yaylı pop.

**Mantık akışı aynı kalır.** Hangi aracın çıkabildiği, hangi durağa gittiği, kimin bindiği ve sıranın düzeni `src/core` tarafından belirlenir. Yalnız bu geçişlerin **görsel süresi ve yolu** uzar.

### B1. Zemin
- **Oyun alanı zemini:**
  - Gökyüzü `#DFF3FF`; otopark kartının altından itibaren çimen `#BDEBC8`.
  - Kenarlarda 6 küçük ağaç: 26 pt yeşil daire, `sway ±6°`, 2,4 s döngü, farklı gecikmelerle.
  - Üstte bir bulut 28 s'de kayar.
- **Durak alanı:**
  - Beyaz kart, köşe 24. Üst bant (sıra alanı) krem `#FFF2CC`.
  - Boş yerler: kesik çizgili `#B9C7DB` çerçeve ve soluk "P" yazısı.
  - Solda mavi "P" tabelası.
- **Otopark:**
  - Açık asfalt `#CBD5E1`, beyaz 3 pt çerçeve, köşe 22.
  - Satır çizgileri `rgba(255,255,255,.55)`.
  - Ortada sarı kesik şerit `#FFD23F` (çıkış yolu hissi).
- **Araç gölgesi:** `drop-shadow(0 3px 0 rgba(31,42,68,.16))` karşılığı. RN'de aracın altında 3 pt kaydırılmış yarı saydam aynı sprite ya da yuvarlak gölge kullanılır.
- **Tema:** Bu renkler varsayılan "Gökyüzü" temasıdır (Aşama C). `src/game/skins.ts` → `Theme` alanlarından okunur.

### B2. Olay zaman çizelgesi (referanstaki değerler)
| Olay | Süre / değer | Ayrıntı |
|---|---|---|
| Dokunma | 0–420 ms | Aracın merkezinden halka: çap 40 → 100 pt, kenar 3 pt `#FF4FA3` (yolcu rengi de olabilir), opaklık 1 → 0. Araç 1,1x büyüyüp geri döner |
| Sürüş 1 | 800 ms, smoothstep `x²(3−2x)` | Otoparktaki yerinden çıkış yoluna, sonra yol boyunca durak hizasına. Düz ışınlanma yok |
| Sürüş 2 | 400 ms, smoothstep | Durak yerine girer. Ölçek 1 → 1,35 (duraktaki boyut). Gölge 3 → 8 pt büyür |
| Yaylanma | 200 ms | Ölçeğe `+0,08·sin(π·k)` |
| Toz | sürüş boyunca 4 parça, 140 ms arayla, her biri 600 ms | Beyaz daire, çap 14 → 32 pt, opaklık 0,8 → 0. Aracın arkasında, sağa-sola dönüşümlü ±12 pt |
| Biniş | yolcu başına 450 ms | Sıranın başı kavisle uçar: tepe yüksekliği 70 pt (`y − sin(π·k)·70`), ölçek 1,25 → 0,55, dönüş 0 → 30° |
| Koltuk pop | 150 ms | `RiderTop` 1,6 → 1 ölçek |
| Sayaç | 150 ms | `n/N` rozeti 1,3x atar |
| Nota etiketi | 700 ms | "Do ♪", "Re ♪"… aracın yanından 42 pt yükselir ve söner |
| Sıra ilerlemesi | 200 ms | Kalan yolcular bir adım sola kayar |
| Doldu | rozet 1300 ms, konfeti 1100 ms | Rozet "Doldu!" `#FFC21A`: 150 ms'de 0,6 → 1,1 pop, sonra ±0,04 nabız. Konfeti: 18 parça, ışınsal hız 0,12–0,20 pt/ms, yerçekimi 0,00025 pt/ms², 7×11 pt, dönen, renkler `COLORS` |
| Ayrılış | 900 ms, smoothstep | Araç yukarı doğru ekran dışına (y → −90). Son 300 ms'de solar. `LEAVE_MS` bu değere çıkar |
| Kombo | 1900 ms | Sağ üstte "Süper! xN" `#8B3BE0`, 8° eğik. 150 ms'de 0,5 → 1,1 pop, sonra ±0,05 sallanma |
| Durak doluyor | 2 yer kalınca | Boş yer çerçevesi sarı `#FFC21A` yanıp söner (500 ms) |
| Kazanma | — | Konfeti yağmuru (24 parça, yukarıdan), yıldızlar 250 ms arayla tek tek dolar, coinler sayaca uçar (`FlyCoins.tsx` var, kullan) |

**Oyun hızı ayarıyla ilişki:** Biniş adımı bugün `SPEED_MS` kadar. Yeni biniş animasyonu 450 ms'dir; mantık adımı ile görsel adım birbirinden ayrılır.
- **Seçenek 1 (önerilen):** Biniş mantığı `max(SPEED_MS, 160)` ms arayla ilerler. Her yolcunun uçuşu 450 ms sürer ve uçuşlar üst üste binebilir; koltuğa varınca pop olur. Bu durumda `slow` / `normal` / `fast` ritmi korunur.
- Ayarlar'daki "Hız" seçeneği kalır.

**Kombo kuralı:** 2,5 s içinde arka arkaya dolan araç sayısı ≥ 3 ise kombo gösterilir (`x3`, `x4`…). Sayaç 2,5 s ara verince sıfırlanır. Bu yalnız görseldir, ödül vermez.

**Yükselen gam:** Arka arkaya binişlerde nota sırası Do Re Mi Sol La Do' (`board_0`…`board_5`), sonra başa döner. 1,2 s biniş olmazsa gam baştan başlar.

### B3. Sesler

**Paket:** `npx expo install expo-audio`. API'yi SDK 58 belgesinden doğrula: `https://docs.expo.dev/versions/v58.0.0/sdk/audio/`.

**Ses modülü** (`src/game/sound.ts`):
- Açılışta bütün `.wav` dosyaları önceden yüklenir.
- Aynı sesin üst üste çalabilmesi için her ses en az 3 oynatıcılık bir havuzla tutulur (sırayla kullanılır). Hedef gecikme 50 ms altı.
- Ses modu: iOS'ta sessiz anahtarına uyar. Arka plandaki müziği kesmez; karışım yapar.
- API: `play(event: SoundEvent, opts?: { note?: number })`, `setEnabled(effects: boolean)`, `preload()`.
- Web'de ve test ortamında sessizce çalışmayabilir; hata fırlatmaz (`try/catch`).

**Ses üretimi:** `scripts/make_sounds.py` (Python 3 + numpy, yalnız standart `wave` modülüyle yazar).
- Çıktı: `assets/sounds/sky/<olay>.wav`, mono, 44 100 Hz, 16 bit. Her ses kısa; toplam 400 KB altı.
- Zarf: 10 ms atak, üstel sönüm (referanstaki `exponentialRamp`).
- Parametreler (`ref/sesler.html` ile aynı):

| Dosya | Sentez |
|---|---|
| `tap.wav` | sinüs 1100 Hz 50 ms, kazanç 0,2 + gürültü 30 ms bandpass 3 kHz, kazanç 0,08 |
| `slide.wav` | üçgen 110 → 240 Hz 380 ms, kazanç 0,18 + gürültü 350 ms bandpass 600 Hz, kazanç 0,05 |
| `board_0..5.wav` | sinüs [523, 587, 659, 784, 880, 1047] Hz 220 ms, kazanç 0,22 + bir oktav üstü 120 ms, kazanç 0,05 |
| `full.wav` | sinüs 1319 Hz 300 ms + 90 ms sonra 1760 Hz 400 ms + 20 ms'de gürültü 80 ms bandpass 500 Hz |
| `combo.wav` | üçgen 523 / 659 / 784 / 1047 Hz, 70 ms arayla, her biri 250 ms, kazanç 0,16 |
| `stuck.wav` | sinüs 180 → 120 Hz 350 ms, kazanç 0,25 |
| `win.wav` | üçgen 784 / 988 / 1175 / 1568 Hz, 120 ms arayla, her biri 450 ms + 500 ms'de alkış: gürültü 900 ms bandpass 2,5 kHz, kazanç 0,09 |
| `coin.wav` | kare dalga 2000 + 180·i Hz (i = 0..4), 60 ms arayla, her biri 80 ms, kazanç 0,04 |

Tepe seviyesi −3 dBFS'ye normalize edilir, kırpma olmaz. Üretilen `.wav` dosyaları depoya eklenir (derleme sırasında Python gerekmez).

### B4. Olay → ses + titreşim (`src/game/feel.ts`)
| Olay | Ses | Titreşim (`expo-haptics`) |
|---|---|---|
| Araca dokun | `tap` | `impactAsync(Light)` |
| Durağa kayma başlar | `slide` | – |
| Yolcu koltuğa varır | `board_k` | `selectionAsync()` |
| Araç doldu | `full` | `impactAsync(Medium)` |
| Kombo | `combo` | iki kez `Light`, 80 ms arayla |
| Önü kapalı (bump) | `tap` (kısık) | `impactAsync(Heavy)` (bugünkü gibi) |
| Durak doluyor | `stuck` | `notificationAsync(Warning)` |
| Seviye bitti | `win` | `notificationAsync(Success)` |
| Coin sayaca varır | `coin` | `impactAsync(Light)` |

Bugünkü `haptic()` fonksiyonu `feel.ts`'e taşınır ya da ona bağlanır. Mevcut titreşim ayarına ve yeni ses ayarlarına uyar.

### B5. Ayarlar: `SettingsScreen.tsx` + `src/game/storage.ts`
`Progress` nesnesine eklenecek alanlar:
- `sfx: boolean` (varsayılan `true`)
- `ambience: boolean` (varsayılan `true`)
- `haptics: boolean` (varsayılan `true`)
- `asmr: 'calm' | 'normal' | 'max'` (varsayılan `'max'`)

Eski kayıtlarda bu alanlar yoksa varsayılan atanır (`storage.ts` içindeki normalize bölümü, `speed` gibi). Bulut eşitleme (`src/core/cloud.ts`) bu alanları taşımak zorunda değil; cihaz ayarıdır.

ASMR yoğunluğu şunları belirler:

| | Sakin | Normal | Maksimum |
|---|---|---|---|
| Konfeti parçası | 0 | 10 | 18 (kazanmada 24) |
| Toz bulutu | 0 | 2 | 4 |
| Nota etiketi | yok | var | var |
| Gam | tek nota (`board_0`) | gam | gam + oktav katmanı |
| Kombo rozeti | yok | var | var |

Ayarlar ekranında yeni bölüm "Ses ve his": üç anahtar ve 3'lü bir segment. Metinler tr ve en.

### B kabul ölçütleri
- [ ] Araç durağa ışınlanmadan, yol boyunca kayarak gidiyor; toz bulutu var; yerine girince yaylanıyor.
- [ ] Yolcular sıradan kavisle zıplıyor, koltuk pop'u ve sayaç atışı var. Yolcular insan figürü.
- [ ] Ardışık binişlerde gam yükseliyor; ara verince sıfırlanıyor.
- [ ] Doldu rozeti, konfeti, "ding", yukarı çıkış ve 3+ dolumda kombo rozeti çalışıyor.
- [ ] Ses kapatılınca hiç ses yok; titreşim kapatılınca hiç titreşim yok.
- [ ] "Sakin" modda konfeti ve toz yok; "Hareketi azalt" açıkken süsler duruyor.
- [ ] Oyun sonuçları değişmedi: aynı seviye aynı hamlelerle aynı sonucu veriyor. Bütün testler geçiyor.
- [ ] Banner reklam ve oyun alanı sığma düzeni bozulmadı (küçük iPhone SE boyutunda dene).
- [ ] `scripts/make_sounds.py` çalıştırılınca `assets/sounds/sky/*.wav` yeniden üretiliyor. Commit `Faz 6B`.

---

## Aşama C — Hareketli temalar ve para türleri

### C1. Veri: `src/core/market.ts`
- `MarketItem`'a `onlyWith?: 'coins' | 'gems' | 'tickets' | 'iap'` ve `iapId?: string` alanları eklenir.
- **Tema listesi** (`C('theme', ...)` satırları):

| id | Ad (tr / en) | Para | Fiyat | Nadirlik |
|---|---|---|---|---|
| `theme:gokyuzu` | Gökyüzü / Sky | bedava | 0 | common, `FREE` |
| `theme:bahar` | Bahar / Spring | `coins` | 800 | common |
| `theme:sahil` | Sahil / Beach | `coins` | 1200 | rare |
| `theme:kar` | Karlı Kasaba / Snow Town | `gems` | 80 | rare |
| `theme:neon` | Gece Neon / Neon Night | `gems` | 150 | epic |
| `theme:orman` | Orman / Forest | `tickets` | 6 | rare |
| `theme:lunapark` | Lunapark / Funfair | `iap` (`parxi.theme_lunapark`) | App Store kademesi | legend |

- **Eski tema kimlikleri** (`gece`, `okyanus`, `gunbatimi`, `col`, `uzay`, `sehir`) silinmez. Açık ve hareketli sürümleriyle `MARKET`'te kalır, ama satışta gösterilmez (`hidden: true` gibi bir alan). Sahibi kullanmaya devam eder.
  - `orman`, `kar`, `neon` ve `sahil` aynı id ile yeni tabloya geçer. Yeni kurala bağlanır, ama zaten sahip olanın elinde kalır.
- **Varsayılan:** `DEFAULT_COSMETICS.theme = 'theme:gokyuzu'`. Kayıtta `theme:gece` takılıysa `theme:gokyuzu`'ya çevrilir (`storage.ts` normalize). `gece` sahipliği silinmez.
- Fiyatlar tek yerde durur ve Remote Config ile ayarlanabilir: `prices.ts` → `PRICE_BOUNDS` / `applyPriceConfig` yapısına `themePrices` eklenir. Sınır dışı değer yok sayılır.

### C2. Satın alma kuralları
- **`buyItem`** (coin ile): `onlyWith` varsa ve `'coins'` değilse `{ ok: false, reason: 'currency' }` döner.
- **`buyItemWithGems`:** `onlyWith === 'gems'` ise fiyat `item.price`'tır (elmas). `onlyWith` başka bir para birimiyse reddedilir. `onlyWith` yoksa bugünkü `gemPriceFor` davranışı aynen kalır.
- **Yeni `buyItemWithTickets(w, id)`:** Yalnız `onlyWith === 'tickets'` öğeler için. Cüzdandaki `tickets` (`src/core/wallet.ts`) düşer.
  - `Wallet` tipine `tickets` eklemek gerekiyorsa `src/game/economy.ts` üzerinden `Progress.tickets` ile bağla.
- **IAP teması:**
  - `monetization.ts` → `PRODUCTS`'a `themeLunapark: { id: 'parxi.theme_lunapark', type: 'non-consumable', usd: 2.99 }` eklenir (fiyat yer tutucu).
  - `src/game/purchases.ts` → `applyPurchase` ve `restoreNonConsumable` bu ürünü `owned`'a ekler.
  - Market'te düğme mağaza fiyatını gösterir.
- **Sandık / çark / sürpriz kutu:** `onlyWith` alanı olan bütün öğeler bu havuzlardan çıkarılır:
  - `chests.ts` → `pickItem` havuzu.
  - `market.ts` → `mysteryPool`.
  - Çarkın ürün verdiği yer varsa orası da.
- **Set ödülü** (`SET_BONUS.theme`): gizli eski temalar ve IAP teması "hepsini topla" sayımına girmez.

### C3. Tema görünümü: `src/game/skins.ts`
- `Theme` arayüzü genişler:
  - `sky`, `ground`, `board`, `boardLine`, `lane`, `stop`, `queue`, `panel`
  - `decor`: hareketli süs türü, `'clouds' | 'waves' | 'petals' | 'snow' | 'neon' | 'leaves' | 'funfair'`
  - `ambience`: ses dosyası adı
  - `celebrate`: kutlama efekti türü
- Bütün temalarda tahta **açık ve okunaklı** kalır. Araç sprite'ları her zeminde seçilebilmeli.

| Tema | sky | ground | board | Hareket | Ortam sesi |
|---|---|---|---|---|---|
| Gökyüzü | #DFF3FF | #BDEBC8 | #CBD5E1 | bulut kayar, ağaç sallanır | kuş (çok kısık) |
| Bahar | #FDEBF3 | #CDEFC0 | #E2E8F0 | çiçek sallanır, kelebek uçar | kuş + rüzgâr |
| Sahil | #CFF1FF | #FBE7B5 | #DCE4EE | dalga, güneş, martı | dalga |
| Karlı Kasaba | #E6F0FA | #F7FAFD | #D5DEE9 | kar yağar | rüzgâr + çan |
| Gece Neon | #2B2350 (yalnız gökyüzü koyu; tahta açık) | #3B2F6B | #D9DEF0 | neon ışık akar | lo-fi ritim |
| Orman | #DDF5E6 | #A9DDB6 | #D3DDE6 | yaprak düşer | kuş + dere |
| Lunapark | #FFE9D6 | #FFD0E2 | #E5E7F0 | dönme dolap, ampuller yanıp söner, konfeti | müzik kutusu |

- **Süs katmanı** yeni bileşende: `src/ui/game/Decor.tsx`. Oyun alanının kenarında kalır, dokunmayı engellemez (`pointerEvents="none"`). "Hareketi azalt" ve ASMR "Sakin" modunda durur.
- **Ortam sesleri:** `make_sounds.py`'a eklenir. Döngülenebilir, 4–8 s, çok kısık (−24 dBFS civarı). `assets/sounds/<tema>/ambience.wav`. Ayarlar'daki "Ortam sesi" ile kapanır.
- **Eski tema id'leri:** Sahipliği olanlar için en yakın yeni görünüme eşlenir:
  - `okyanus` → Sahil paleti
  - `gunbatimi` → Bahar paleti, turuncu tonlu
  - `col` → Sahil
  - `uzay` → Gece Neon
  - `sehir` → Gökyüzü
  - `gece` → Gökyüzü
  - Hepsi açık tahta.

### C4. Market "Temalar" sayfası
Referans: `ref/temalar.png`.
- Filtre hapları: **Hepsi · Coin · Elmas · Bilet · Özel**.
- İki sütunlu kartlar:
  - Üstte hareketli küçük önizleme (aynı `Decor` bileşeni, küçük ölçekte).
  - Ad ve "YALNIZ COIN / YALNIZ ELMAS / YALNIZ BİLET / ÖZEL" etiketi.
  - Altta fiyat düğmesi, para ikonuyla (`assets/icons/coin.png`, `gem.png`, `ticket.png`).
- Karta dokununca ortam sesi 2 s çalar (ses açıksa).
- Sahip olunan temada "Kullan" / "Kullanılıyor" görünür.
- Garaj → Kozmetik (`Cosmetics.tsx`) tema listesi gizli eski temaları **yalnız sahipse** gösterir.

### C5. Testler: `src/core/market.test.ts`, `economy.test.ts`
- [ ] `onlyWith: 'gems'` tema coinle alınamaz; elmasla alınır, `item.price` kadar elmas düşer.
- [ ] `onlyWith: 'coins'` tema elmasla alınamaz.
- [ ] `onlyWith: 'tickets'` tema yalnız biletle alınır; yetersiz bilette `reason` döner.
- [ ] `onlyWith` öğeleri `rollChest`, `mysteryPool` ve çark havuzunda hiç çıkmaz (binlerce rastgele denemeyle).
- [ ] IAP teması `applyPurchase` ve `restoreNonConsumable` ile sahipliğe eklenir.
- [ ] Eski kayıt: `theme:gece` takılı kayıt yüklenince `theme:gokyuzu` takılı olur; `owned` içindeki eski temalar kaybolmaz.
- [ ] Set ödülü sayımı gizli ve IAP temaları saymaz.

### C kabul ölçütleri
- [ ] Testler yazıldı ve geçiyor; `tsc` ve `lint` temiz.
- [ ] Her tema oyunda farklı zemin, süs ve ortam sesiyle görünüyor; tahta okunaklı.
- [ ] Market filtreleri ve kart etiketleri doğru.
- [ ] Commit `Faz 6C`.

---

## Aşama D — Kontrol ve belgeler
1. `npx tsc --noEmit`, `npm test`, `npx expo lint`, `npx expo-doctor`.
2. Web'de telefon (390×844) ve iPad (820×1180) boyutunda her ana ekranın görüntüsünü al. Referans PNG'lerle yan yana karşılaştır.
3. Belgeleri güncelle:
   - `docs/PLAN.md`: Faz 6 maddelerini işaretle.
   - `docs/PLAN-RENKLI-ASMR.md`: durumu "uygulandı" yap.
   - `docs/STORE.md`: `parxi.theme_lunapark` ürünü, açıklama metinleri (tr/en), yeni ekran görüntüsü listesi.
4. TestFlight için komutu belgeye yaz: `npx eas-cli@latest build -p ios --profile production --auto-submit`. Derlemeyi kendin başlatma; kullanıcı başlatır.
5. Commit `Faz 6D` ve push.

## Yapma listesi
- Oyun kurallarını, seviye üretimini, ödül ve fiyat dengesini (tema fiyatları dışında) değiştirme.
- Araç sprite'larını, `PersonView` ve `RiderTop` çizimlerini değiştirme; yerine daire, top ya da blob çizme.
- Koyu tema seçeneği ekleme.
- Telifli ses veya müzik indirme. Bütün sesler `make_sounds.py` ile üretilir.
- `ios/` ve `android/` klasörlerini elle düzenleme.
- Firebase proje ayarlarına, AdMob kimliklerine, `eas.json` profillerine dokunma.
