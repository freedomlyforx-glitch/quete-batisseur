#!/usr/bin/env python3
"""Variantes de couleur d'un sprite (PNG transparent), sans rien redessiner.
    python3 variantes.py teinte  source.png sortie.png degres [saturation]   -> tourne toutes les couleurs
    python3 variantes.py lueur   source.png sortie.png degres_cible          -> ne recolore que la lueur orangée (énigme)
"""
import sys, colorsys
import numpy as np
from PIL import Image
mode, src, out, deg = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
sat = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
im = Image.open(src).convert('RGBA'); a = np.asarray(im).astype(float) / 255
rgb, alpha = a[..., :3], a[..., 3]
hsv = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8), 'RGB').convert('HSV')).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
if mode == 'teinte':
    h = (h + deg) % 360; s = np.clip(s * sat, 0, 1)
else:
    lueur = (s > .45) & (v > .45) & ((h < 62) | (h > 345))      # orange, jaune, doré vifs
    h = np.where(lueur, deg, h)
out_hsv = np.dstack([h * 255 / 360, s * 255, v * 255]).astype(np.uint8)
res = np.asarray(Image.fromarray(out_hsv, 'HSV').convert('RGB'))
Image.fromarray(np.dstack([res, (alpha * 255).astype(np.uint8)]), 'RGBA').save(out, optimize=True)
