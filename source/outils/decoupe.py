#!/usr/bin/env python3
"""Découpe une planche de sprites sur fond magenta en sprites de jeu (PNG transparents, vrais pixels, peu de couleurs).

    python3 decoupe.py planche.png COLONNESxLIGNES facteur nom1,nom2,... dossier_de_sortie [couleurs]

Chaque sprite est détouré (fond magenta retiré, frange rose nettoyée), réduit d'un même facteur pour garder
les proportions entre monstres, puis ramené à une petite palette pour retrouver de vrais pixels nets.
Un nom "-" saute la case. Facteurs utilisés pour ce jeu : 0.30 pour les monstres, 0.34 pour les gardiens, 0.14 pour le héros.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def magenta(a, fort=True):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    if fort:
        # le fond lui-même : magenta pur, presque sans vert (un violet du sprite a du bleu en plus et reste épargné)
        return (r > 212) & (b > 212) & (g < 62) & (abs(r - b) < 30)
    # la frange : un mélange du magenta du fond et du contour sombre (rouge et bleu égaux, pas de vert)
    return (g < 78) & (abs(r - b) < 34) & (r > 92) & (b > 92)


def detourer(a):
    """Renvoie le masque du sujet (True = sprite)."""
    fond = magenta(a, True)
    sujet = ~fond
    for _ in range(2):
        bord = sujet & ndi.binary_dilation(~sujet, structure=np.ones((3, 3), bool))
        retire = bord & magenta(a, False)
        if not retire.any():
            break
        sujet &= ~retire
    return sujet


def reduire(rgb, masque, facteur, couleurs):
    h, w = masque.shape
    W, H = max(1, round(w * facteur)), max(1, round(h * facteur))
    alpha = masque.astype(np.float32)
    pre = rgb.astype(np.float32) * alpha[..., None]
    def taille(x):
        return np.asarray(Image.fromarray(x.astype(np.float32), mode='F').resize((W, H), Image.BOX))
    A = taille(alpha)
    C = np.stack([taille(pre[..., k]) for k in range(3)], -1)
    C = np.where(A[..., None] > 1e-3, C / np.maximum(A[..., None], 1e-3), 0)
    opaque = A >= 0.5
    img = Image.fromarray(np.clip(C, 0, 255).astype(np.uint8), 'RGB')
    # petite palette : seulement à partir des pixels du sprite
    pix = np.asarray(img)[opaque]
    if len(pix):
        echantillon = Image.fromarray(pix.reshape(-1, 1, 3), 'RGB')
        pal = echantillon.quantize(colors=couleurs, method=Image.MEDIANCUT, dither=Image.NONE)
        img = img.quantize(palette=pal, dither=Image.NONE).convert('RGB')
    out = np.dstack([np.asarray(img), (opaque * 255).astype(np.uint8)])
    out[~opaque] = 0
    return Image.fromarray(out, 'RGBA')


def contour(img, couleur=(22, 14, 34)):
    """Ajoute un pixel de contour sombre là où le sprite touche le vide sans bord foncé (lisibilité sur tous les fonds)."""
    a = np.asarray(img).copy()
    op = a[..., 3] > 0
    lum = a[..., :3].astype(int).sum(-1)
    voisin_vide = ndi.binary_dilation(~op, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)) & op
    clair = voisin_vide & (lum > 240)
    a[clair, :3] = (a[clair, :3].astype(int) * 0.45 + np.array(couleur) * 0.55).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def decouper(chemin, colonnes, lignes, facteur, noms, sortie, couleurs=32):
    im = Image.open(chemin).convert('RGB')
    a = np.asarray(im)
    H, W = a.shape[:2]
    sujet = detourer(a)
    lab, n = ndi.label(sujet, structure=np.ones((3, 3), int))
    objets = ndi.find_objects(lab)
    aires = ndi.sum(sujet, lab, range(1, n + 1))
    cw, ch = W / colonnes, H / lignes
    cases = {}
    for i, sl in enumerate(objets):
        if aires[i] < 60:
            continue  # poussières
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        k = int(cy // ch) * colonnes + int(cx // cw)
        cases.setdefault(k, []).append(i + 1)
    resultats = []
    for k in range(colonnes * lignes):
        nom = noms[k] if k < len(noms) else ''
        if not nom or nom == '-' or k not in cases:
            continue
        m = np.isin(lab, cases[k])
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        spr = reduire(a[y0:y1, x0:x1], m[y0:y1, x0:x1], facteur, couleurs)
        spr = contour(spr)
        # recadrage au plus juste
        bb = spr.getbbox()
        if bb:
            spr = spr.crop(bb)
        spr.save(f'{sortie}/{nom}.png', optimize=False)
        resultats.append((nom, spr.size, (x1 - x0, y1 - y0)))
    return resultats


if __name__ == '__main__':
    chemin, grille, facteur, noms, sortie = sys.argv[1:6]
    couleurs = int(sys.argv[6]) if len(sys.argv) > 6 else 32
    c, l = (int(x) for x in grille.lower().split('x'))
    for nom, taille, source in decouper(chemin, c, l, float(facteur), noms.split(','), sortie, couleurs):
        print(f'{nom:12s} {taille[0]:3d}x{taille[1]:3d}  (source {source[0]}x{source[1]})')
