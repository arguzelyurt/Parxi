# Parxi — Açık, canlı ve ASMR planı (Faz 6)

Durum: **plan hazır, geliştirme için onay bekleniyor** (onaydan önce koda dokunulmaz).
Görsel sunum (planın tasarım kaynağı; uygulama bundan sapmaz): https://claude.ai/artifact/Numg8W7CYBhFTcf9MzTMN8
- Ana sayfa, Ses ve his haritası (dinlenebilir), Hareketli temalar, Lunapark önizleme, Harita, Renk ve boyut sistemi
- **Oyun ekranı: "Planlanan, canlı ve sesli"** (onaylanan hâl; yanında "Şimdi" ekran görüntüsü)

Her aşama ayrı commit olur. Aşama sonunda `tsc`, testler ve web ekran görüntüleriyle kontrol yapılır, ardından TestFlight.

## Kullanıcının istekleri (30 Kasım 2026)
- Genel tema daha **renkli, canlı, açık renkli ve hareketli**; karanlık bir uygulama olmasın.
- Menüler büyük olmak zorunda değil, **makul boyda**.
- Oyun oynarken **ASMR hissi**: arabaların durağa gidişi ve yolcuların binişi daha renkli, daha görsel, daha etkili ve **sesli**.
- Oyun temaları **hareketli**. Bazı temalar **yalnız elmas**, **yalnız coin**, **yalnız bilet** ya da **gerçek parayla** alınır.
- Oyun ekranında **gerçek araç çizimleri** (araba, otobüs, tır) ve **insan figürlü yolcular** kalır (top gibi yuvarlak yolcu yok).

## Kararlar
- **Koyu tema kalkar.** Uygulama tek, açık bir görünüme geçer; Ayarlar'da koyu tema seçeneği olmaz.
- **Sesleri kendimiz üretiriz** (özgün sentez, lisans sorunu yok). Floxi'deki kararla aynı yol.
- **Araç ve yolcu çizimleri aynen kalır** (`scripts/make_vehicles.py`, `PersonView`, `RiderTop`). Değişen: zemin, çevre, hareket, ses ve efektler.
- Tema fiyatları başlangıç değeri. Hepsi tek yerde (`src/core/market.ts`, `prices.ts`) durur ve Remote Config ile ayarlanabilir.

## Aşama A — Açık renk sistemi ve makul boyutlar
1. **Renk sistemi** (`src/game/palette.ts`; `UI` token'ları tek bir açık set olur, koyu değerler silinir):

   | Ad | Renk | Kullanım |
   |---|---|---|
   | Gökyüzü | #DFF3FF | ana zemin |
   | Zemin | #F4F7FB | ikincil zemin |
   | Kart | #FFFFFF | kartlar |
   | Güneş | #FFB020 | ana düğme |
   | Mercan | #FF5A5F | |
   | Nane | #22C27A | |
   | Okyanus | #3A86FF | |
   | Üzüm | #8B5CF6 | |
   | Mürekkep | #1F2A44 | metin |

   - Kartlarda "basılabilir" alt gölge var.
   - Kontrast en az 4.5:1.
   - `app.json`: `userInterfaceStyle: light`, açılış ekranı açık renk, durum çubuğunda koyu yazı.
2. **Boyutlar:**

   | Öğe | Şimdi | Yeni |
   |---|---|---|
   | Ekran başlığı | 30 | 22 |
   | Oyna düğmesi yazısı | 28 | 22 |
   | Kart başlığı | 20 | 16–17 |
   | Kısayol kartı | 88 | 64 pt |
   | Sekme çubuğu | 78 | 70 pt |
   | Metin / etiket | 15 / 13 | 13 / 11 |

   Dokunma alanları en az 44 pt kalır.
3. **Ana sayfa** (sunumdaki 1. ekran):
   - Zemin: gökyüzü + çimen, kayan bulutlar, güneş.
   - Parxi harfleri sırayla zıplar.
   - Vitrin arabası süzülür.
   - Beyaz "kaldığın yerden" kartı.
   - Işık geçen "Oyna" düğmesi.
   - 4'lü küçük kısayol: Günlük, Görevler, Sandık, Temalar.
   - Beyaz alt sekme çubuğu; seçili sekme renkli haplı.
4. **Bütün ekranlar aynı dile geçer:** Market (Sandıklar, Elmas), Garaj, Günlük, Ayarlar, Görevler paneli, can/sandık/çark pencereleri, kazanma ve tıkanma kartları, hesap. Uygulama ikonu ve açılış ekranı açık zemine uyarlanır.
5. **Harita (Katlı otopark) açık zeminde:** gökyüzü, beyaz kat kartları, sarı şeritli rampa (sunumdaki 6. ekran). Yapı ve kurallar aynı kalır.
6. "Hareketi azalt" açıkken süs hareketleri durur. iPad'de ortalanmış sütun korunur.

## Aşama B — Oyun ekranı ve ASMR anları (onaylanan canlı tasarım)
1. **Zemin:**
   - Açık gökyüzü, otopark kenarlarında çimen ve sallanan ağaçlar, kayan bulut.
   - Otopark beyaz çizgili açık asfalt; araçların çıkış yolunda sarı kesik şerit.
   - Durak beyaz kart; sıra alanı krem.
2. **Dokunma:** Araca dokununca etrafında halka çıkar, araç 1,1x büyür. Ses: yumuşak "tık". Titreşim hafif.
3. **Sürüş:**
   - Araç yol boyunca kayarak durağa gider (düz ışınlanma yok).
   - Hızlanır ve yavaşlar, gölgesi büyür, arkasından 3–4 toz bulutu kalkar.
   - Yer yerine girince hafifçe yaylanır.
   - Ses: "vınn" motor + lastik sürtünmesi.
4. **Biniş:**
   - Sıranın başındaki yolcu kavis çizerek zıplar ve araca biner.
   - Koltukta yolcu "pat" diye belirir, sayaç (1/4 → 4/4) atar, yeşil halka ve "+1" çıkar.
   - Sıra bir adım ilerler.
   - **Yükselen gam:** arka arkaya binişlerde her yolcu bir üst notayı çalar (Do, Re, Mi, Sol, La). Ara verince gam baştan başlar.
   - Titreşim çok hafif (selection).
5. **Araç doldu:**
   - "Doldu!" rozeti ve küçük konfeti patlaması.
   - Ses: iki notalı "ding" + kapı "pof". Titreşim orta.
   - Araç yukarı doğru sürülüp çıkar.
6. **Kombo:**
   - Kısa sürede arka arkaya dolan 3+ araçta "Süper! x3" rozeti sallanır.
   - Ses: yükselen arpej.
7. **Durak doluyor:** Boş yer sarı yanıp söner. Ses yumuşak ve alçak bir "bum" (korkutmaz). Titreşim kısa.
8. **Kazanma:** Konfeti yağmuru, yıldızlar tek tek dolar, kısa melodi + alkış hışırtısı, coinler sayaca uçar.
9. **Sesler** (`expo-audio`):
   - Açılışta önceden yüklenen küçük ses havuzu; gecikme 50 ms altında.
   - Aynı ses üst üste binebilir (havuz).
   - iOS'ta sessiz anahtarına uyar; arka plandaki müziği kesmez.

   | An | Ses | Titreşim (`expo-haptics`) |
   |---|---|---|
   | Araca dokun | yumuşak "tık", kâğıt hışırtısı | hafif |
   | Durağa kayma | "vınn" motor | – |
   | Yolcu biner | ksilofon notası (yükselen gam) | çok hafif |
   | Araç doldu | "ding" + kapı "pof" | orta |
   | Kombo | yükselen arpej | çift hafif |
   | Durak doluyor | alçak yumuşak "bum" | kısa uyarı |
   | Seviye bitti | kısa melodi + alkış | başarı |
   | Coin toplanır | ince tıngırtı | tık tık |

10. **Ses üretimi (kendimiz):**
    - `scripts/make_sounds.py` (Python + numpy) her sesi sentezler: sinüs/üçgen dalga, gürültü patlaması, hızlı zarf, hafif yankı.
    - Çıktı `assets/sounds/<tema>/<olay>.wav` (kısa, mono, 44.1 kHz; toplam birkaç yüz KB).
    - Sunumdaki "Dinle" sesleri başlangıç noktası; beğenilene kadar bu betikle ayarlanır.
11. **Ayarlar:**
    - Efekt sesleri, Ortam sesi/müzik, Titreşim.
    - **ASMR yoğunluğu: Sakin / Normal / Maksimum** (varsayılan Maksimum). Parça sayısını, sallanmayı ve ses katmanlarını belirler.
12. **Performans:**
    - Bütün efektler native driver ile.
    - Aynı anda en çok belirli sayıda parça (konfeti, toz); zayıf cihazda kendiliğinden sadeleşir.
    - Oyun ekranının banner ile sığma düzeni korunur.
13. **Değişmeyenler:** Oyun kuralları, seviye üretimi, yıldızlar ve güçlendiriciler aynı kalır. Yalnız sunum değişir.

## Aşama C — Hareketli temalar ve para türleri
1. **Tema ne değiştirir:** oyun zemini ve çevresi (hareketli), otopark zemini, durak görünümü, ortam sesi ve müziği, kutlama efekti. Tahta her temada açık ve okunaklı kalır.
2. **Market'te "Temalar" sayfası:**
   - Filtreler: Hepsi · Coin · Elmas · Bilet · Özel.
   - Her kartta hareketli önizleme, dokununca ortam sesi kısa çalar.
3. **Ödeme kısıtı:**
   - `market.ts` öğelerine `onlyWith: 'coins' | 'gems' | 'tickets' | 'iap'` alanı eklenir.
   - "Yalnız X" temalar başka parayla alınamaz.
   - Bu temalar sandıktan ve çarktan çıkmaz.
   - "Özel" temalar tüketilmeyen IAP ürünüdür (`parxi.theme_<ad>`), geri yüklenebilir.
4. **Temalar** (başlangıç fiyatları; hepsi hareketli):

   | Tema | Hareket ve ses | Para | Fiyat |
   |---|---|---|---|
   | Gökyüzü (varsayılan, bedava) | bulutlar kayar, kuş sesi | – | – |
   | Sahil | dalgalar, güneş, martı | yalnız coin | 1.200 |
   | Bahar | çiçekler sallanır, kelebek | yalnız coin | 800 |
   | Karlı Kasaba | kar yağar, çan | yalnız elmas | 80 |
   | Gece Neon | ışık akar, lo-fi ritim | yalnız elmas | 150 |
   | Orman | yapraklar düşer, kuş | yalnız bilet | 6 |
   | Lunapark (Efsane) | dönme dolap, ampuller, atlıkarınca durak, konfeti, müzik kutusu | Özel (gerçek para) | [fiyat App Store kademesinden seçilecek] |

5. **Eski temalar** (gece, okyanus, orman, günbatımı, kar, çöl, neon, sahil, uzay, şehir):
   - Açık ve hareketli sürümlerine dönüşür; kimse sahip olduğunu kaybetmez.
   - Varsayılan "gece" teması "Gökyüzü" olur.
   - Sahip olunan bir tema yeni listede "yalnız X" olsa bile sahibinde kalır.
6. **Ödeme kısıtının testleri:** yanlış parayla alınamaz; sandık ve çark havuzunda yok; IAP teması geri yüklemede gelir.

## Aşama D — Kontrol ve yayın
- `tsc`, bütün testler, web'de telefon ve iPad boyutunda ekran görüntüleri.
- TestFlight ile telefonda ses, titreşim ve akıcılık denemesi.
- `docs/PLAN.md` (Faz 6) ve `docs/STORE.md` güncellenir: tema IAP ürünleri, metinler.
- **App Store ve Play ekran görüntüleri yeniden çekilir** (açık tema yüzünden eskileri artık uygulamayı yansıtmaz), iPad görüntüleri dahil.

## Sıra
A → B → C → D. Her aşamadan sonra commit ve push, Mac klasörü eşitlenir, kullanıcı TestFlight ile dener.
