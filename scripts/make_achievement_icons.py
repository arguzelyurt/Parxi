# Game Center başarım görselleri (1024x1024, yuvarlak kırpılacağı için ortalı): python3 scripts/make_achievement_icons.py
from __future__ import annotations

import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 1024
FONT = os.path.join(ROOT, 'node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf')

# (kimlik, zemin rengi, araba görseli, rozet yazısı)
ITEMS = [
    ('first_level', '#3A86FF', 'altin', '1'),
    ('level_25', '#1FAF4B', 'taksi', '25'),
    ('level_100', '#8E2DE2', 'super', '100'),
    ('level_250', '#E53935', 'canavar', '250'),
    ('level_500', '#FF7A00', 'hiper', '500'),
    ('level_1000', '#161A2E', 'efsane', '1000'),
    ('stars_50', '#00B5D1', 'golf', '★50'),
    ('stars_300', '#2962FF', 'cabrio', '★300'),
    ('stars_1500', '#2B2350', 'krom', '★1500'),
    ('cars_10', '#38B2AC', 'minik', '10'),
    ('cars_25', '#B0578D', 'klasik', '25'),
    ('cars_47', '#7A5B00', 'ejder', '47'),
    ('streak_7', '#F2994A', 'dondurma', '7'),
    ('streak_30', '#C0392B', 'retrobus', '30'),
    ('first_style', '#FF4FA8', 'minibus', '✓'),
    ('special_car', '#2D6A4F', 'pizza', '★'),
    ('full_set', '#5B4BDB', 'kraliyet', '✓'),
]


def font(size: int, text: str) -> ImageFont.FreeTypeFont:
    # Nunito'da ★ ✓ yok: sistem yazı tipine düş
    path = '/System/Library/Fonts/Apple Symbols.ttf' if text in ('★', '✓') else FONT
    return ImageFont.truetype(path, size)


def star(d: ImageDraw.ImageDraw, cx: float, cy: float, r: float, color: str) -> None:
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    d.polygon(pts, fill=color)


def main() -> None:
    out = os.path.join(ROOT, 'store/achievements')
    os.makedirs(out, exist_ok=True)
    for key, bg, car, badge in ITEMS:
        im = Image.new('RGB', (S, S), bg)
        d = ImageDraw.Draw(im, 'RGBA')
        for i in range(18):  # güneş ışınları
            a0, a1 = i * 20, i * 20 + 10
            d.pieslice([-300, -300, S + 300, S + 300], a0, a1, fill=(255, 255, 255, 22))
        d.ellipse([92, 92, S - 92, S - 92], fill=(255, 255, 255, 235), outline='#FFC928', width=36)
        art = Image.open(os.path.join(ROOT, f'assets/cars/{car}.png')).convert('RGBA')
        art = art.crop(art.getbbox())
        k = min(700 / art.width, 360 / art.height)
        art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
        im.paste(art, ((S - art.width) // 2, 500 - art.height), art)
        # alttaki rozet
        d.rounded_rectangle([262, 580, S - 262, 790], radius=105, fill=bg, outline='#FFC928', width=18)
        number = badge.lstrip('★') if badge != '★' else '★'
        text_x = S / 2
        if badge.startswith('★') and len(badge) > 1:
            star(d, 345, 685, 56, '#FFC928')
            text_x = S / 2 + 55
        if number == '✓':
            d.line([(440, 690), (495, 742), (590, 630)], fill='#FFFFFF', width=46, joint='curve')
        elif number == '★':
            star(d, S / 2, 688, 82, '#FFC928')
        else:
            d.text((text_x, 685), number, font=font(140, number), fill='#FFFFFF', anchor='mm')
        im.save(os.path.join(out, f'{key}.png'), optimize=True)
    print(len(ITEMS), 'görsel →', out)


if __name__ == '__main__':
    main()
