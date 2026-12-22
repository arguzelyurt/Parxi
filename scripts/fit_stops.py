# Gemini tente görsellerini (macenta arka plan) oyuna hazırlar: gemini/durak-<ad>.png → assets/stops/<ad>.png
from __future__ import annotations

import numpy as np
from PIL import Image
from scipy import ndimage

W = 1200

for name in ('klasik', 'tramvay', 'kumsal', 'kis', 'havalimani'):
    a = np.array(Image.open(f'gemini/durak-{name}.png').convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    magenta = np.minimum(r, b) - g  # arka planda ~255, tentede düşük
    bg = magenta > 120
    alpha = np.where(bg, 0.0, 255.0)
    # kenardaki pembe saçak: arka plana komşu şeritte macentayı sil
    ring = ndimage.binary_dilation(bg, iterations=5) & ~bg
    alpha[ring] = np.clip((120 - magenta[ring]) / 100, 0, 1) * 255
    spill = np.where(ring, np.clip(magenta, 0, None), 0)
    a[..., 0] -= spill
    a[..., 2] -= spill
    im = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha]).astype(np.uint8), 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    im.save(f'assets/stops/{name}.png', optimize=True)
    print(name, im.size)
