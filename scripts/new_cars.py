#!/usr/bin/env python3
"""Gemini'den gelen yeni garaj arabalarını oyuna ekler (260 → 1000. seviye).

1. docs/GEMINI-PROMPTS.md'deki promptlarla görselleri üret.
2. Dosyaları gemini/<anahtar>.png adıyla koy (ör. gemini/buggy.png).
3. python3 scripts/new_cars.py          # sola bakanlar için: --flip buggy,hotrod
Görseli olan arabalar eklenir, olmayanlar atlanır; tekrar çalıştırmak güvenlidir.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# (anahtar, açıldığı seviye, Türkçe ad, İngilizce ad, Gemini tarifi)
CARS = [
    ('buggy', 300, 'Kumul Buggy', 'Dune Buggy', 'a turquoise dune buggy with roll cage, big knobby tires and roof lights'),
    ('hotrod', 340, 'Hot Rod', 'Hot Rod', 'a candy-apple purple 1932 hot rod with exposed chrome V8 engine and side exhaust pipes'),
    ('gtklasik', 380, 'Klasik GT', 'Classic GT', 'a British racing green 1960s grand tourer coupe with wire wheels and chrome details'),
    ('arazi6', 420, 'Altı Tekerli', 'Six Wheeler', 'a sand-colored 6x6 off-road luxury pickup with snorkel and light bar'),
    ('camper', 460, 'Macera Karavanı', 'Adventure Camper', 'a teal expedition camper truck with roof tent, ladder and spare wheel'),
    ('ruzgar', 500, 'Rüzgar', 'Speedster', 'a pearl white open speedster supercar with blue racing stripes'),
    ('kraliyet', 545, 'Kraliyet', 'Royal Limo', 'a midnight blue ultra-luxury sedan with gold trim and small flag on the hood'),
    ('lemans', 590, 'Dayanıklılık Yarışçısı', 'Endurance Racer', 'an orange and light blue endurance prototype race car with large rear fin'),
    ('retrobus', 635, 'Çift Katlı', 'Double Decker', 'a red vintage double-decker bus with cream window frames'),
    ('hiper', 680, 'Hiper', 'Hypercar', 'a matte black hypercar with glowing orange accents and carbon aero parts'),
    ('kar', 725, 'Kar Aracı', 'Snow Cat', 'a bright red snow expedition vehicle on rubber tracks with a roof rack'),
    ('krom', 770, 'Krom Yıldız', 'Chrome Star', 'a mirror chrome futuristic sports coupe with soft pink and cyan reflections'),
    ('amfibi', 815, 'Amfibi', 'Amphibious', 'a yellow amphibious sports car with boat-shaped hull and small propeller at the rear'),
    ('neonracer', 860, 'Neon Yarışçı', 'Neon Racer', 'a deep violet cyber sports car with cyan neon light lines and enclosed wheels'),
    ('hover', 900, 'Havada Süzülen', 'Hover Coupe', 'a white and teal hover car without wheels, four glowing thrusters underneath'),
    ('marsgezgin', 940, 'Mars Gezgini', 'Mars Rover', 'a pressurized six-wheel mars rover with glass cockpit, antennas and solar panel'),
    ('ejder', 970, 'Ejderha', 'Dragon', 'an emerald and gold supercar with dragon-scale bodywork and small wing-like spoilers'),
    ('efsane', 1000, 'Parxi Efsanesi', 'Parxi Legend', 'a solid gold and diamond-white ultimate concept car with a sweeping aerodynamic body and subtle blue glow'),
]


# Gemini görsellerinin arka planı tam siyah: eşik düşük, çamurluk içleri korunur
CUT = {'keep_gaps': 28, 'th': 12}


def edit(path: str, anchor: str, text: str) -> None:
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert anchor in s, f'{path}: "{anchor}" bulunamadı'
    open(p, 'w', encoding='utf-8').write(s.replace(anchor, text + anchor, 1))


def main() -> None:
    flip = set(sys.argv[sys.argv.index('--flip') + 1].split(',')) if '--flip' in sys.argv else set()
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    added = []
    for key, level, tr, en, _ in CARS:
        src = os.path.join(ROOT, 'gemini', f'{key}.png')
        garage = open(os.path.join(ROOT, 'src/core/garage.ts'), encoding='utf-8').read()
        if not os.path.exists(src) or f"key: '{key}'" in garage:
            continue
        from fit_car import fit  # Pillow/numpy/scipy yalnız görsel varsa gerekir

        fit(os.path.join(ROOT, 'assets/cars', f'{key}.png'), key in flip, src, **CUT)
        # seviye sırasını koru: daha yüksek seviyeli ilk arabanın önüne, yoksa listenin sonuna
        later = next((m for m in re.finditer(r"  \{ key: '\w+', level: (\d+) \},\n", garage) if int(m.group(1)) > level), None)
        anchor = later.group(0) if later else '];\n\n/** Yalnız market'
        edit('src/core/garage.ts', anchor, f"  {{ key: '{key}', level: {level} }},\n")
        edit('src/ui/CarArt.tsx', '  // Market\'e özel\n', f"  {key}: require('../../assets/cars/{key}.png'),\n")
        for lang, name in (('tr', tr), ('en', en)):
            edit(f'src/i18n/{lang}.ts', "  'money.coins':", f"  'car.{key}': '{name}',\n")
        added.append(key)
    garage = open(os.path.join(ROOT, 'src/core/garage.ts'), encoding='utf-8').read()
    missing = [c[0] for c in CARS if f"key: '{c[0]}'" not in garage]
    print('Eklenen:', ', '.join(added) or '-')
    print(f'Görseli bekleyen ({len(missing)}):', ', '.join(missing) or '-')


if __name__ == '__main__':
    main()
