#!/usr/bin/env python3
"""Découpe une planche sur fond magenta en images fines pour le jeu (WebP transparent, 4 pixels d'image par pixel de jeu).

    python3 decoupe_hd.py planche.png COLONNESxLIGNES facteur nom1,nom2,... dossier_de_sortie [qualité] [serre]

facteur : taille finale / taille sur la planche. Un nom "-" saute la case. Facteurs utilisés pour les combats :
1.20 pour les monstres, 1.36 pour les gardiens, 0.56 pour le héros.
Le fond magenta est retiré, sa frange rose nettoyée, puis l'image est réduite avec un bord doux.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def detourer(a, serre=False):
    """serre : pour les sujets violets, dont les ombres ressemblent à la frange du fond."""
    r, g, b = (a[..., k].astype(int) for k in range(3))
    if serre:
        fond = (r > 212) & (b > 212) & (g < 62) & (abs(r - b) < 30)
        sujet, rose = ~fond, (abs(r - b) < 26) & (np.minimum(r, b) - g > 95) & (r > 150)
        for _ in range(2):
            sujet &= ~(sujet & ndi.binary_dilation(~sujet, structure=np.ones((3, 3), bool)) & rose)
        return sujet
    fond = (r > 190) & (b > 190) & (g < 95) & (abs(r - b) < 48)
    sujet = ~fond
    # la frange : pixels du bord où le rouge et le bleu dominent nettement le vert, à parts égales
    rose = (abs(r - b) < 46) & (np.minimum(r, b) - g > 42) & (r > 70)
    for _ in range(3):
        bord = sujet & ndi.binary_dilation(~sujet, structure=np.ones((3, 3), bool))
        ret = bord & rose
        if not ret.any():
            break
        sujet &= ~ret
    return sujet


def reduire(rgb, m, f):
    """Réduction avec bord doux : les couleurs du bord sont d'abord étendues dehors, pour ne ramener aucun rose."""
    h, w = m.shape
    W, H = max(1, round(w * f)), max(1, round(h * f))
    _, idx = ndi.distance_transform_edt(~m, return_indices=True)
    plein = rgb[idx[0], idx[1]]
    im = Image.fromarray(plein.astype(np.uint8), 'RGB').resize((W, H), Image.LANCZOS)
    al = Image.fromarray((m * 255).astype(np.uint8), 'L').resize((W, H), Image.BICUBIC if f > 1 else Image.LANCZOS)
    al = np.clip((np.asarray(al).astype(float) - 60) * 255 / 150, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([np.asarray(im), al]), 'RGBA')


def cases(chemin, colonnes, lignes, serre=False):
    a = np.asarray(Image.open(chemin).convert('RGB'))
    H, W = a.shape[:2]
    m = detourer(a, serre)
    lab, n = ndi.label(m, structure=np.ones((3, 3), int))
    objets = ndi.find_objects(lab)
    aires = ndi.sum(m, lab, range(1, n + 1))
    d = {}
    for i, sl in enumerate(objets):
        if aires[i] < 40:
            continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        d.setdefault(int(cy // (H / lignes)) * colonnes + int(cx // (W / colonnes)), []).append(i + 1)
    out = {}
    for k, ids in d.items():
        q = np.isin(lab, ids)
        ys, xs = np.where(q)
        s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out[k] = (a[s], q[s], (xs.min(), ys.min()))
    return out


if __name__ == '__main__':
    chemin, grille, f, noms, sortie = sys.argv[1:6]
    q = int(sys.argv[6]) if len(sys.argv) > 6 and sys.argv[6].isdigit() else 86
    c, l = (int(x) for x in grille.split('x'))
    d = cases(chemin, c, l, 'serre' in sys.argv)
    for k, nom in enumerate(noms.split(',')):
        if nom == '-' or k not in d:
            continue
        im = reduire(d[k][0], d[k][1], float(f))
        im.save(f'{sortie}/{nom}.webp', quality=q, method=6, alpha_quality=90)
        print(nom, im.size)
