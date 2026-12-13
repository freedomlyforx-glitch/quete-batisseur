#!/usr/bin/env python3
"""Prépare un décor de combat : réduit l'image à la taille du jeu (288 x 432) et à une petite palette (vrais pixels nets).
    python3 fond.py source.png sortie.png [couleurs]
Affiche aussi la ligne où le sol rencontre le mur (repérée par le plus fort changement entre deux bandes) : c'est une
indication, à vérifier à l'œil sur l'image, puis à inscrire dans la table SOL de source/main.js (les combattants se
posent un peu sous cette ligne)."""
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
couleurs = int(sys.argv[3]) if len(sys.argv) > 3 else 48
im = Image.open(src).convert('RGB').resize((288, 432), Image.LANCZOS)
im = im.quantize(colors=couleurs, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
im.save(out, optimize=True)
a = np.asarray(im).astype(float)
lignes = a.mean(axis=1)                      # couleur moyenne de chaque ligne
d = np.abs(lignes[6:] - lignes[:-6]).sum(axis=1)
y0, y1 = int(432 * .30), int(432 * .70)
print('ligne du sol vers y =', y0 + int(np.argmax(d[y0:y1])) + 3, '| taille', im.size, '| haut', tuple(int(v) for v in lignes[:4].mean(axis=0)), '| bas', tuple(int(v) for v in lignes[-4:].mean(axis=0)))
